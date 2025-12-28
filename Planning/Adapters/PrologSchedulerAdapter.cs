using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using APBA_PlanningAPI.DTOs;

namespace APBA_PlanningAPI.Adapters
{
    /// <summary>
    /// Adapter responsible for executing SWI Prolog (run.pl) as an external process
    /// and mapping the JSON output into strongly typed .NET objects used by the Planning API.
    /// </summary>
    /// <remarks>
    /// This adapter is the process boundary for Prolog execution. It is intentionally isolated
    /// behind <see cref="IPrologSchedulerAdapter"/> to allow mocking in tests, and to allow
    /// switching transports in the future (for example, HTTP service) without changing application services.
    /// </remarks>
    public sealed class PrologSchedulerAdapter : IPrologSchedulerAdapter
    {
        private readonly string _swiplPath;
        private readonly string _workingDir;
        private readonly string _entryFile;
        private readonly string _algorithm;

        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNameCaseInsensitive = true,
            NumberHandling = JsonNumberHandling.AllowReadingFromString,
            AllowTrailingCommas = true,
            ReadCommentHandling = JsonCommentHandling.Skip
        };

        public PrologSchedulerAdapter(
            string swiplPath,
            string workingDir,
            string entryFile = "run.pl",
            string algorithm = "schedule_algorithm")
        {
            _swiplPath = string.IsNullOrWhiteSpace(swiplPath)
                ? throw new ArgumentNullException(nameof(swiplPath))
                : swiplPath;

            _workingDir = Directory.Exists(workingDir)
                ? workingDir
                : throw new DirectoryNotFoundException(workingDir);

            _entryFile = string.IsNullOrWhiteSpace(entryFile) ? "run.pl" : entryFile;
            _algorithm = string.IsNullOrWhiteSpace(algorithm) ? "schedule_algorithm" : algorithm;
        }

        public async Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunAsync(DateOnly date)
        {
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var goalWithDate = $"{_algorithm}('{dateStr}')";

            var (stdout, stderr, exitCode) = await RunPrologAsync(goalWithDate).ConfigureAwait(false);

            if (exitCode != 0)
                throw BuildPrologFailure(exitCode, stdout, stderr);

            var result = DeserializeFirstJson<PrologResult>(stdout, stderr);
            return MapSingleResource(result);
        }

        public async Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunHeuristicsAsync(
            DateOnly date)
        {
            const string algorithm = "schedule_atc_on";
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var goalWithDate = $"{algorithm}('{dateStr}')";

            var (stdout, stderr, exitCode) = await RunPrologAsync(goalWithDate).ConfigureAwait(false);

            if (exitCode != 0)
                throw BuildPrologFailure(exitCode, stdout, stderr);

            var result = DeserializeFirstJson<PrologResult>(stdout, stderr);
            return MapSingleResource(result);
        }

        public async Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunGeneticAsync(
            DateOnly date)
        {
            const string algorithm = "schedule_ga_on";
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var goalWithDate = $"{algorithm}('{dateStr}')";

            var (stdout, stderr, exitCode) = await RunPrologAsync(goalWithDate).ConfigureAwait(false);

            if (exitCode != 0)
                throw BuildPrologFailure(exitCode, stdout, stderr);

            var result = DeserializeFirstJson<PrologResult>(stdout, stderr);
            return MapSingleResource(result);
        }

        public async Task<(IReadOnlyList<PrologSequenceItemMultipleResources> sequence, int totalDelayHours)>
            RunAlgorithmMultipleResourcesAsync(DateOnly date)
        {
            const string algorithm = "schedule_on";
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var goalWithDate = $"{algorithm}('{dateStr}')";

            var (stdout, stderr, exitCode) = await RunPrologAsync(goalWithDate).ConfigureAwait(false);

            if (exitCode != 0)
                throw BuildPrologFailure(exitCode, stdout, stderr);

            var result = DeserializeFirstJson<PrologResultMultipleResources>(stdout, stderr);

            var list = new List<PrologSequenceItemMultipleResources>(result.Assignments?.Count ?? 0);
            if (result.Assignments == null) return (list, result.TotalDelayMinutes);

            list.AddRange(result.Assignments.Select(item => new PrologSequenceItemMultipleResources
            {
                Name = item.VesselId ?? string.Empty,
                StartUnload = item.StartHour,
                EndLoad = item.EndHour,
                EtaHour = item.EtaHour,
                DesiredDeparture = item.DesiredDepartureHour,
                DelayMinutes = item.DelayMinutes,
                DockId = item.DockId ?? string.Empty,
                CraneId = item.CraneId ?? string.Empty,
                StorageId = item.StorageId ?? string.Empty,
                StaffIds = item.StaffIds ?? new List<string>()
            }));

            return (list, result.TotalDelayMinutes);
        }

        public async Task<RebalanceResultDto> RunRebalanceAsync(DateOnly date)
        {
            const string algorithm = "rebalance_docks_on";
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var goalWithDate = $"{algorithm}('{dateStr}')";

            var (stdout, stderr, exitCode) = await RunPrologAsync(goalWithDate).ConfigureAwait(false);

            if (exitCode != 0)
                throw BuildPrologFailure(exitCode, stdout, stderr);

            return DeserializeFirstJson<RebalanceResultDto>(stdout, stderr);
        }

        private async Task<(string stdout, string stderr, int exitCode)> RunPrologAsync(string goalWithDate)
        {
            var psi = BuildProcessStartInfo(goalWithDate);

            using var proc = Process.Start(psi) ?? throw new InvalidOperationException("Failed to start SWI-Prolog.");

            var stdoutTask = proc.StandardOutput.ReadToEndAsync();
            var stderrTask = proc.StandardError.ReadToEndAsync();

            await proc.WaitForExitAsync().ConfigureAwait(false);

            var stdout = await stdoutTask.ConfigureAwait(false);
            var stderr = await stderrTask.ConfigureAwait(false);

            return (stdout, stderr, proc.ExitCode);
        }

        private ProcessStartInfo BuildProcessStartInfo(string goalWithDate)
        {
            return new ProcessStartInfo
            {
                FileName = _swiplPath,
                Arguments = $"-q -s \"{_entryFile}\" -g \"{goalWithDate}\" -t halt",
                WorkingDirectory = _workingDir,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8
            };
        }

        private static InvalidOperationException BuildPrologFailure(int exitCode, string stdout, string stderr)
        {
            var safeOut = TruncateForError(stdout, 2000);
            var safeErr = TruncateForError(stderr, 2000);

            var msg =
                $"Prolog exited with code {exitCode}. " +
                $"stderr: {safeErr} " +
                $"stdout: {safeOut}";

            return new InvalidOperationException(msg);
        }

        /// <summary>
        /// Extracts the first complete JSON value (object or array) from stdout, tolerating logs before and after.
        /// Properly handles strings and escapes.
        /// </summary>
        private static T DeserializeFirstJson<T>(string stdout, string stderr)
        {
            var text = stdout ?? string.Empty;

            // Trim leading whitespace and BOM
            text = text.TrimStart('\uFEFF', ' ', '\t', '\r', '\n');

            // IMPORTANT:
            // Prolog often prints lists like [(a,b,c),...] which start with '[' but are NOT JSON.
            // Our real JSON payload is emitted as an object { ... }.
            // So, if there is any '{' in the output, we prefer extracting the first JSON object.
            var objIndex = text.IndexOf('{');

            if (objIndex >= 0)
            {
                var jsonObj = ExtractBalancedJson(text, objIndex, '{', '}');
                return DeserializeWithContext<T>(jsonObj, stdout, stderr);
            }

            // Fallback: only if no object exists, try to parse a JSON array
            var arrIndex = text.IndexOf('[');
            if (arrIndex >= 0)
            {
                var jsonArr = ExtractBalancedJson(text, arrIndex, '[', ']');
                return DeserializeWithContext<T>(jsonArr, stdout, stderr);
            }

            throw new InvalidOperationException(
                $"No JSON found in Prolog output.\nSTDOUT:\n{stdout}\nSTDERR:\n{stderr}"
            );
        }

        private static string ExtractBalancedJson(string text, int start, char open, char close)
        {
            var depth = 0;
            var inString = false;
            var escape = false;

            for (var i = start; i < text.Length; i++)
            {
                var c = text[i];

                if (inString)
                {
                    if (escape)
                    {
                        escape = false;
                        continue;
                    }

                    if (c == '\\')
                    {
                        escape = true;
                        continue;
                    }

                    if (c == '"') inString = false;
                    continue;
                }

                if (c == '"')
                {
                    inString = true;
                    continue;
                }

                if (c == open) depth++;
                else if (c == close)
                {
                    depth--;
                    if (depth == 0)
                        return text.Substring(start, i - start + 1);
                }
            }

            throw new InvalidOperationException(
                $"JSON block was not closed correctly.\nSTDOUT:\n{text}"
            );
        }

        private static T DeserializeWithContext<T>(string json, string stdout, string stderr)
        {
            try
            {
                return JsonSerializer.Deserialize<T>(json, JsonOptions)!;
            }
            catch (JsonException ex)
            {
                throw new InvalidOperationException(
                    $"Failed to deserialize JSON into {typeof(T).Name}.\nJSON:\n{json}\nSTDERR:\n{stderr}\nSTDOUT:\n{stdout}",
                    ex
                );
            }
        }


        private static (IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours) MapSingleResource(
            PrologResult result)
        {
            var list = new List<PrologSequenceItem>(result.sequence?.Count ?? 0);
            if (result.sequence == null) return (list, result.totalDelay);

            list.AddRange(result.sequence.Select(it => new PrologSequenceItem
            {
                Name = it.name ?? string.Empty,
                StartUnload = it.startUnload,
                EndLoad = it.endLoad,
                ArrivalHour = it.arrivalHour,
                DesiredDeparture = it.desiredDeparture
            }));

            return (list, result.totalDelay);
        }

        private static string TruncateForError(string? value, int max)
        {
            if (string.IsNullOrEmpty(value)) return string.Empty;
            value = value.Trim();
            return value.Length <= max ? value : value.Substring(0, max) + "...";
        }

        private sealed class PrologResult
        {
            public int count { get; set; }
            public List<Item>? sequence { get; set; }
            public int totalDelay { get; set; }
        }

        private sealed class Item
        {
            public string? name { get; set; }
            public int startUnload { get; set; }
            public int endLoad { get; set; }
            public int arrivalHour { get; set; }
            public int? desiredDeparture { get; set; }
        }

        public sealed class PrologResultMultipleResources
        {
            public string Date { get; set; } = string.Empty;
            public int ScheduledVessels { get; set; }
            public int TotalDelayMinutes { get; set; }
            public List<Assignment>? Assignments { get; set; }
            public List<string>? Warnings { get; set; }
        }

        public sealed class Assignment
        {
            public string? CraneId { get; set; }
            public int DelayMinutes { get; set; }
            public int DesiredDepartureHour { get; set; }
            public string? DockId { get; set; }
            public int EndHour { get; set; }
            public int EtaHour { get; set; }
            public List<string>? StaffIds { get; set; }
            public int StartHour { get; set; }
            public string? StorageId { get; set; }
            public string? VesselId { get; set; }
        }
    }
}
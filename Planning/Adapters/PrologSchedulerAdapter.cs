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
    /// This adapter acts as the bridge between the managed .NET environment and the logic engine in Prolog.
    /// It handles process lifecycle, character encoding, and output parsing (JSON extraction).
    /// </remarks>
    public sealed class PrologSchedulerAdapter : IPrologSchedulerAdapter
    {
        private readonly string _swiplPath;
        private readonly string _workingDir;
        private readonly string _entryFile;
        private readonly string _algorithm;

        /// <summary>
        /// Global JSON serialization settings optimized for Prolog output.
        /// Handles string-to-number conversion and skips comments.
        /// </summary>
        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNameCaseInsensitive = true,
            NumberHandling = JsonNumberHandling.AllowReadingFromString,
            AllowTrailingCommas = true,
            ReadCommentHandling = JsonCommentHandling.Skip
        };

        /// <summary>
        /// Initializes a new instance of the adapter with the necessary environment paths.
        /// </summary>
        /// <param name="swiplPath">Path to the swipl executable.</param>
        /// <param name="workingDir">Directory where the Prolog source files reside.</param>
        /// <param name="entryFile">The main Prolog file to load (defaults to run.pl).</param>
        /// <param name="algorithm">The primary predicate to call for standard scheduling.</param>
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

        /// <summary>
        /// Executes the standard brute-force/optimal scheduling algorithm via Prolog.
        /// </summary>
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

        /// <summary>
        /// Executes the Apparent Tardiness Cost (ATC) heuristic algorithm via Prolog.
        /// </summary>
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

        /// <summary>
        /// Executes the Genetic Algorithm (GA) scheduler via Prolog.
        /// </summary>
        public async Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunGeneticAsync(
            DateOnly date,
            int? populationSize = null,
            int? generations = null,
            double? mutationRate = null,
            int? maxTimeSeconds = null,
            string? mode = null
        )
        {
            const string algorithm = "schedule_ga_on";
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

            // Every field besides date is optional, send 0 for "use default"
            var popArg = populationSize ?? 0;
            var genArg = generations ?? 0;

            // Prolog expects numbers, keep invariant culture, and use 0 for default
            var mutArg = mutationRate.HasValue
                ? mutationRate.Value.ToString("0.################", CultureInfo.InvariantCulture)
                : "0";

            var maxTimeArg = maxTimeSeconds ?? 0;

            // Mode is optional, default to multi if not provided
            var modeArg = string.IsNullOrWhiteSpace(mode) ? "multi" : mode.Trim().ToLowerInvariant();

            // Build Prolog goal: schedule_ga_on('YYYY-MM-DD',Pop,Gens,Mut,MaxTime,Mode)
            // Mode is an atom, so quote it
            var goalWithArgs = $"{algorithm}('{dateStr}',{popArg},{genArg},{mutArg},{maxTimeArg},'{EscapePrologAtom(modeArg)}')";

            var (stdout, stderr, exitCode) = await RunPrologAsync(goalWithArgs).ConfigureAwait(false);

            if (exitCode != 0)
                throw BuildPrologFailure(exitCode, stdout, stderr);

            var result = DeserializeFirstJson<PrologResult>(stdout, stderr);

            // Keep your existing mapping for now
            return MapSingleResource(result);
        }

        
        // Escapes single quotes for Prolog atoms inside single quotes
        private static string EscapePrologAtom(string value)
        {
            return value.Replace("'", "''");
        }


        /// <summary>
        /// Executes the high-complexity "Multiple Resources" algorithm which includes 
        /// Docks, Cranes, and Staff assignments in a single pass.
        /// </summary>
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
        
        /// <summary>
        /// GA that consumes the multi-resource JSON output you showed (assignments, dockId, craneId, staffIds, storageId).
        /// </summary>
        public async Task<(IReadOnlyList<PrologSequenceItemMultipleResources> sequence, int totalDelayMinutes)>
            RunGeneticMultipleResourcesAsync(
                DateOnly date,
                int? populationSize = null,
                int? generations = null,
                double? mutationRate = null,
                int? maxTimeSeconds = null,
                string? mode = null
            )
        {
            const string algorithm = "schedule_ga_on";
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

            var popArg = populationSize ?? 0;
            var genArg = generations ?? 0;

            var mutArg = mutationRate.HasValue
                ? mutationRate.Value.ToString("0.################", CultureInfo.InvariantCulture)
                : "0";

            var maxTimeArg = maxTimeSeconds ?? 0;

            var modeAtom = SanitizePrologAtom(string.IsNullOrWhiteSpace(mode) ? "multi" : mode.Trim().ToLowerInvariant());

            var goalWithArgs = $"{algorithm}('{dateStr}',{popArg},{genArg},{mutArg},{maxTimeArg},{modeAtom})";

            var (stdout, stderr, exitCode) = await RunPrologAsync(goalWithArgs).ConfigureAwait(false);

            if (exitCode != 0)
                throw BuildPrologFailure(exitCode, stdout, stderr);

            // The stdout contains a lot of text then a JSON object, DeserializeFirstJson extracts the JSON safely
            var result = DeserializeFirstJson<PrologResultMultipleResources>(stdout, stderr);

            var list = new List<PrologSequenceItemMultipleResources>(result.Assignments?.Count ?? 0);
            if (result.Assignments == null) return (list, result.TotalDelayMinutes);

            list.AddRange(result.Assignments.Select(item => new PrologSequenceItemMultipleResources
            {
                Name = item.VesselId ?? string.Empty,
                StartUnload = item.StartHour,
                EndLoad = item.EndHour,
                DesiredDeparture = item.DesiredDepartureHour,
                DelayMinutes = item.DelayMinutes,
                DockId = item.DockId ?? string.Empty,
                CraneId = item.CraneId ?? string.Empty,
                StorageId = item.StorageId ?? string.Empty,
                EtaHour = item.EtaHour,
                StaffIds = item.StaffIds ?? new List<string>()
            }));

            return (list, result.TotalDelayMinutes);
        }
        
        // Only allow simple atoms like: multi, single, multi_resources
        private static string SanitizePrologAtom(string value)
        {
            var trimmed = value.Trim().ToLowerInvariant();
            var ok = trimmed.All(ch => char.IsLetterOrDigit(ch) || ch == '_');
            return ok && trimmed.Length > 0 ? trimmed : "multi";
        }

        /// <summary>
        /// Executes the dock rebalancing logic in Prolog to determine optimal vessel-to-dock distribution.
        /// </summary>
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

        /// <summary>
        /// Internal helper to orchestrate the external process execution of SWI-Prolog.
        /// Captures standard output and error streams asynchronously.
        /// </summary>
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

        /// <summary>
        /// Configures the process parameters for SWI-Prolog execution.
        /// Disables shell execution and redirects streams for secure and predictable output handling.
        /// </summary>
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

        /// <summary>
        /// Formats a detailed exception when the Prolog process returns a non-zero exit code.
        /// Truncates large outputs to keep error logs manageable.
        /// </summary>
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
        /// Extracts the first complete JSON value (object or array) from stdout.
        /// Robust against non-JSON logging or noise printed by Prolog predicates.
        /// </summary>
        private static T DeserializeFirstJson<T>(string stdout, string stderr)
        {
            var text = stdout ?? string.Empty;

            // Trim leading whitespace and BOM
            text = text.TrimStart('\uFEFF', ' ', '\t', '\r', '\n');
            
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

        /// <summary>
        /// Scans text to extract a balanced JSON string using opening and closing delimiters.
        /// Correctly skips content inside quotes and handles escaped characters.
        /// </summary>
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

        /// <summary>
        /// Deserializes a specific JSON string into the target type, providing 
        /// execution context if a failure occurs.
        /// </summary>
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

        /// <summary>
        /// Internal mapping of Prolog results into the sequence format expected by the API.
        /// </summary>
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

        /// <summary>
        /// Utility to truncate strings to ensure error logs are not excessively large.
        /// </summary>
        private static string TruncateForError(string? value, int max)
        {
            if (string.IsNullOrEmpty(value)) return string.Empty;
            value = value.Trim();
            return value.Length <= max ? value : value.Substring(0, max) + "...";
        }

        /// <summary>
        /// Represents the standard JSON structure returned by Prolog for single-resource scheduling algorithms 
        /// (Brute Force, Heuristics, and Genetic).
        /// </summary>
        private sealed class PrologResult
        {
            /// <summary> Gets or sets the total number of vessels successfully scheduled. </summary>
            public int count { get; set; }

            /// <summary> Gets or sets the ordered sequence of scheduled vessels. </summary>
            public List<Item>? sequence { get; set; }

            /// <summary> Gets or sets the cumulative delay across all vessels in hours. </summary>
            public int totalDelay { get; set; }
        }

        /// <summary>
        /// Represents an individual vessel assignment within the standard PrologResult sequence.
        /// </summary>
        private sealed class Item
        {
            /// <summary> Gets or sets the vessel's unique name or identifier. </summary>
            public string? name { get; set; }

            /// <summary> Gets or sets the hour the vessel starts the unloading process. </summary>
            public int startUnload { get; set; }

            /// <summary> Gets or sets the hour the vessel finishes the loading process. </summary>
            public int endLoad { get; set; }

            /// <summary> Gets or sets the Estimated Time of Arrival (ETA) in hour format. </summary>
            public int arrivalHour { get; set; }

            /// <summary> Gets or sets the vessel's requested departure time. Nullable if not specified. </summary>
            public int? desiredDeparture { get; set; }
        }

        /// <summary>
        /// Represents the more complex JSON structure returned by the "Multiple Resources" algorithm.
        /// Maps specific resources (docks, cranes, staff) to each vessel assignment.
        /// </summary>
        public sealed class PrologResultMultipleResources
        {
            /// <summary> Gets or sets the date of the schedule in YYYY-MM-DD format. </summary>
            public string Date { get; set; } = string.Empty;

            /// <summary> Gets or sets the total count of vessels included in this plan. </summary>
            public int ScheduledVessels { get; set; }

            /// <summary> Gets or sets the total cumulative delay expressed in minutes. </summary>
            public int TotalDelayMinutes { get; set; }

            /// <summary> Gets or sets the detailed assignments containing vessel-to-resource mappings. </summary>
            public List<Assignment>? Assignments { get; set; }

            /// <summary> Gets or sets diagnostic warnings or performance logs generated by the Prolog engine. </summary>
            public List<string>? Warnings { get; set; }
        }

        /// <summary>
        /// Represents a comprehensive resource assignment for a single vessel visit.
        /// </summary>
        public sealed class Assignment
        {
            /// <summary> Gets or sets the unique identifier of the assigned crane. </summary>
            public string? CraneId { get; set; }

            /// <summary> Gets or sets the delay incurred for this specific vessel in minutes. </summary>
            public int DelayMinutes { get; set; }

            /// <summary> Gets or sets the target departure hour for the vessel. </summary>
            public int DesiredDepartureHour { get; set; }

            /// <summary> Gets or sets the unique identifier of the assigned dock. </summary>
            public string? DockId { get; set; }

            /// <summary> Gets or sets the hour the loading operation is completed. </summary>
            public int EndHour { get; set; }

            /// <summary> Gets or sets the arrival time of the vessel in hours. </summary>
            public int EtaHour { get; set; }

            /// <summary> Gets or sets the list of staff members assigned to this operation. </summary>
            public List<string>? StaffIds { get; set; }

            /// <summary> Gets or sets the hour the unloading operation begins. </summary>
            public int StartHour { get; set; }

            /// <summary> Gets or sets the unique identifier of the storage area allocated for the cargo. </summary>
            public string? StorageId { get; set; }

            /// <summary> Gets or sets the name or IMO identifier of the vessel. </summary>
            public string? VesselId { get; set; }
        }
    }
}
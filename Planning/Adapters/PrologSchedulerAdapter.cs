using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace APBA_PlanningAPI.Adapters
{
    /// <summary>
    /// Runs SWI-Prolog (run.pl) with a goal (default: schedule_algorithm/0) and
    /// parses the JSON result into .NET objects.
    /// </summary>
    public sealed class PrologSchedulerAdapter : IPrologSchedulerAdapter
    {
        private readonly string _swiplPath;
        private readonly string _workingDir;
        private readonly string _entryFile;
        private readonly string _algorithm;

        /// <summary>
        /// Initializes a new instance of the <see cref="PrologSchedulerAdapter"/> class,
        /// which serves as an adapter to execute SWI-Prolog scripts for scheduling purposes.
        /// </summary>
        /// <param name="swiplPath">
        /// The full path to the SWI-Prolog executable.
        /// Cannot be null, empty, or whitespace.
        /// </param>
        /// <param name="workingDir">
        /// The working directory where the Prolog script is located.
        /// Must exist, otherwise a <see cref="DirectoryNotFoundException"/> is thrown.
        /// </param>
        /// <param name="entryFile">
        /// The Prolog script file to execute (default is "run.pl").
        /// If null or empty, the default "run.pl" is used.
        /// </param>
        /// <param name="algorithm">
        /// The Prolog predicate to invoke as the entry point (default is "schedule_algorithm").
        /// If null or empty, the default "schedule_algorithm" is used.
        /// </param>
        public PrologSchedulerAdapter(
            string swiplPath,
            string workingDir,
            string entryFile = "run.pl",
            string algorithm = "schedule_algorithm")
        {
            _swiplPath = string.IsNullOrWhiteSpace(swiplPath)
                ? throw new ArgumentNullException(nameof(swiplPath))
                : swiplPath;
            _workingDir = Directory.Exists(workingDir) ? workingDir : throw new DirectoryNotFoundException(workingDir);
            _entryFile = string.IsNullOrWhiteSpace(entryFile) ? "run.pl" : entryFile;
            _algorithm = string.IsNullOrWhiteSpace(algorithm) ? "schedule_algorithm" : algorithm;
        }

        /// <summary>
        /// Executes Prolog and maps the JSON into a sequence of items and total delay in hours.
        /// </summary>
        public async Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunAsync(DateOnly date)
        {
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var algorithmWithDate = $"{_algorithm}('{dateStr}')";

            var psi = new ProcessStartInfo
            {
                FileName = _swiplPath,
                Arguments = $"-q -s \"{_entryFile}\" -g \"{algorithmWithDate}\" -t halt",
                WorkingDirectory = _workingDir,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8
            };

            using var proc = Process.Start(psi) ?? throw new InvalidOperationException("Failed to start SWI-Prolog.");
            var stdout = await proc.StandardOutput.ReadToEndAsync();
            var stderr = await proc.StandardError.ReadToEndAsync();
            await proc.WaitForExitAsync();

            if (proc.ExitCode != 0)
                throw new InvalidOperationException($"Prolog exited with code {proc.ExitCode}. stderr: {stderr}");

            var json = ExtractJson(stdout);
            if (string.IsNullOrWhiteSpace(json))
                throw new InvalidOperationException("Could not find a valid JSON block in Prolog output.");

            var result = JsonSerializer.Deserialize<PrologResult>(json, JsonOptions)
                         ?? throw new InvalidOperationException("Invalid JSON returned by Prolog.");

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
        /// Executes the Prolog heuristic scheduling engine for the given date
        /// and returns the computed vessel sequence and total delay in hours.
        /// </summary>
        /// <remarks>
        /// This method launches SWI-Prolog as an external process, executing the goal
        /// schedule_atc_on(Date) in the configured working directory.
        /// The Prolog script prints a JSON result, which is parsed into
        /// a <see cref="PrologResult"/> and mapped to a strongly typed
        /// list of <see cref="PrologSequenceItem"/> objects.
        /// </remarks>
        public async Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunHeuristicsAsync(
            DateOnly date)
        {
            const string algorithm = "schedule_atc_on";
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var goalWithDate = $"{algorithm}('{dateStr}')";

            var psi = new ProcessStartInfo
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

            using var proc = Process.Start(psi) ?? throw new InvalidOperationException("Failed to start SWI-Prolog.");
            var stdout = await proc.StandardOutput.ReadToEndAsync();
            var stderr = await proc.StandardError.ReadToEndAsync();
            await proc.WaitForExitAsync();

            if (proc.ExitCode != 0)
                throw new InvalidOperationException($"Prolog exited with code {proc.ExitCode}. stderr: {stderr}");

            var json = ExtractJson(stdout);
            if (string.IsNullOrWhiteSpace(json))
                throw new InvalidOperationException("Could not find a valid JSON block in Prolog output.");

            var result = JsonSerializer.Deserialize<PrologResult>(json, JsonOptions)
                         ?? throw new InvalidOperationException("Invalid JSON returned by Prolog.");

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
        /// Executes the Prolog genetic algorithm scheduler for the given date
        /// and returns the computed vessel sequence and total delay in hours.
        /// </summary>
        /// <remarks>
        /// This method calls the Prolog entry point schedule_ga_on(DateAtom),
        /// which produces a JSON object with fields count, sequence, and totalDelay.
        /// The sequence items match PrologSequenceItem.
        /// </remarks>
        public async Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunGeneticAsync(
            DateOnly date)
        {
            const string algorithm = "schedule_ga_on";
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var goalWithDate = $"{algorithm}('{dateStr}')";

            var psi = new ProcessStartInfo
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

            using var proc = Process.Start(psi) ?? throw new InvalidOperationException("Failed to start SWI-Prolog.");
            var stdout = await proc.StandardOutput.ReadToEndAsync();
            var stderr = await proc.StandardError.ReadToEndAsync();
            await proc.WaitForExitAsync();

            if (proc.ExitCode != 0)
                throw new InvalidOperationException($"Prolog exited with code {proc.ExitCode}. stderr: {stderr}");

            var json = ExtractJson(stdout);
            if (string.IsNullOrWhiteSpace(json))
                throw new InvalidOperationException("Could not find a valid JSON block in Prolog output.");

            var result = JsonSerializer.Deserialize<PrologResult>(json, JsonOptions)
                         ?? throw new InvalidOperationException("Invalid JSON returned by Prolog.");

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
        /// Asynchronously runs a Prolog algorithm to schedule vessels with multiple resources on a given date.
        /// The method starts a process to execute the Prolog program, extracts the results, and returns
        /// the sequence of scheduled vessel activities along with the total delay in hours.
        /// </summary>
        public async Task<(IReadOnlyList<PrologSequenceItemMultipleResources> sequence, int totalDelayHours)>
            RunAlgorithmMultipleResourcesAsync(DateOnly date)
        {
            const string algorithm = "schedule_on";
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var goalWithDate = $"{algorithm}('{dateStr}')";

            var psi = new ProcessStartInfo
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

            using var proc = Process.Start(psi) ?? throw new InvalidOperationException("Failed to start SWI-Prolog.");
            var stdout = await proc.StandardOutput.ReadToEndAsync();
            var stderr = await proc.StandardError.ReadToEndAsync();
            await proc.WaitForExitAsync();

            if (proc.ExitCode != 0)
                throw new InvalidOperationException($"Prolog exited with code {proc.ExitCode}. stderr: {stderr}");

            var json = ExtractJson(stdout);
            if (string.IsNullOrWhiteSpace(json))
                throw new InvalidOperationException("Could not find a valid JSON block in Prolog output.");

            var result = JsonSerializer.Deserialize<PrologResultMultipleResources>(json, JsonOptions)
                         ?? throw new InvalidOperationException("Invalid JSON returned by Prolog.");

            var list = new List<PrologSequenceItemMultipleResources>(result.Assignments?.Count ?? 0);
            if (result.Assignments == null) return (list, result.TotalDelayMinutes);

            list.AddRange(result.Assignments.Select(item => new PrologSequenceItemMultipleResources
            {
                Name = item.VesselId,
                StartUnload = item.StartHour,
                EndLoad = item.EndHour,
                EtaHour = item.EtaHour,
                DesiredDeparture = item.DesiredDepartureHour,
                DelayMinutes = item.DelayMinutes,
                DockId = item.DockId,
                CraneId = item.CraneId,
                StorageId = item.StorageId,
                StaffIds = item.StaffIds
            }));

            return (list, result.TotalDelayMinutes);
        }

        /// <summary>Extract the first JSON object from stdout starting at the first '{'.</summary>
        private static string ExtractJson(string stdout)
        {
            var i = stdout.IndexOf('{');
            return i >= 0 ? stdout[i..].Trim() : string.Empty;
        }

        /// <summary>System.Text.Json options.</summary>
        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNameCaseInsensitive = true,
            NumberHandling = JsonNumberHandling.AllowReadingFromString
        };

        /// <summary>
        /// Represents the result returned by the Prolog script in JSON format.
        /// </summary>
        private sealed class PrologResult
        {
            public int count { get; set; }
            public List<Item>? sequence { get; set; }
            public int totalDelay { get; set; }
        }

        /// <summary>
        /// Represents a single item in the schedule sequence.
        /// </summary>
        private sealed class Item
        {
            public string? name { get; set; }
            public int startUnload { get; set; }
            public int endLoad { get; set; }
            public int arrivalHour { get; set; }
            public int? desiredDeparture { get; set; }
        }

        /// <summary>
        /// Represents the result of the Prolog scheduling algorithm for multiple resources.
        /// </summary>
        public class PrologResultMultipleResources
        {
            public string Date { get; set; }
            public int ScheduledVessels { get; set; }
            public int TotalDelayMinutes { get; set; }
            public List<Assignment> Assignments { get; set; }
            public List<string> Warnings { get; set; }
        }

        /// <summary>
        /// Represents a single assignment for a vessel in the schedule.
        /// </summary>
        public class Assignment
        {
            public string CraneId { get; set; }
            public int DelayMinutes { get; set; }
            public int DesiredDepartureHour { get; set; }
            public string DockId { get; set; }
            public int EndHour { get; set; }
            public int EtaHour { get; set; }
            public List<string> StaffIds { get; set; }
            public int StartHour { get; set; }
            public string StorageId { get; set; }
            public string VesselId { get; set; }
        }
    }
}

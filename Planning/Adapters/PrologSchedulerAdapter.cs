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
        private readonly string _goal;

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
        /// Must exist; otherwise, a <see cref="DirectoryNotFoundException"/> is thrown.
        /// </param>
        /// <param name="entryFile">
        /// The Prolog script file to execute (default is "run.pl").
        /// If null or empty, the default "run.pl" is used.
        /// </param>
        /// <param name="goal">
        /// The Prolog predicate to invoke as the entry point (default is "schedule_algorithm").
        /// If null or empty, the default "schedule_algorithm" is used.
        /// </param>
        public PrologSchedulerAdapter(
            string swiplPath,
            string workingDir,
            string entryFile = "run.pl",
            string goal = "schedule_algorithm")
        {
            _swiplPath = string.IsNullOrWhiteSpace(swiplPath) ? throw new ArgumentNullException(nameof(swiplPath)) : swiplPath;
            _workingDir = Directory.Exists(workingDir) ? workingDir : throw new DirectoryNotFoundException(workingDir);
            _entryFile = string.IsNullOrWhiteSpace(entryFile) ? "run.pl" : entryFile;
            _goal = string.IsNullOrWhiteSpace(goal) ? "schedule_algorithm" : goal;
        }

        /// <summary>
        /// Executes Prolog and maps the JSON into a sequence of items and total delay (in HOURS).
        /// </summary>
        public async Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunAsync(DateOnly date)
        {
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var goalWithDate = $"{_goal}('{dateStr}')";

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

            // run.pl prints "JSON Result:" then the JSON object
            var json = ExtractJson(stdout);
            if (string.IsNullOrWhiteSpace(json))
                throw new InvalidOperationException("Could not find a valid JSON block in Prolog output.");

            var result = JsonSerializer.Deserialize<PrologResult>(json, JsonOptions)
                         ?? throw new InvalidOperationException("Invalid JSON returned by Prolog.");

            // Map to strongly-typed items (object initializer — not positional)
            var list = new List<PrologSequenceItem>(result.sequence?.Count ?? 0);
            if (result.sequence == null) return (list, result.totalDelay);
            list.AddRange(result.sequence.Select(it => new PrologSequenceItem { Name = it.name ??
                string.Empty, StartUnload = it.startUnload, EndLoad = it.endLoad, DesiredDeparture = it.desiredDeparture }));

            return (list, result.totalDelay);
        }
        
        /// <summary>
        /// Executes the Prolog heuristic scheduling engine for the given date
        /// and returns the computed vessel sequence and total delay in hours.
        /// </summary>
        /// <remarks>
        /// This method launches SWI-Prolog as an external process, executing the goal
        /// <c>schedule_atc_on(Date)</c> in the configured working directory.  
        /// The Prolog script prints a JSON result, which is parsed into
        /// a <see cref="PrologResult"/> and mapped to a strongly-typed
        /// list of <see cref="PrologSequenceItem"/> objects.
        /// 
        /// If Prolog exits with a non-zero code, or if no valid JSON is found,
        /// an <see cref="InvalidOperationException"/> is thrown.
        /// </remarks>
        /// <param name="date">
        /// The date for which the heuristic schedule should be generated.
        /// Vessel visits with ETA on or after this date are considered.
        /// </param>
        public async Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunHeuristicsAsync(DateOnly date)
        {
            const string goal = "schedule_atc_on";
            var dateStr = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var goalWithDate = $"{goal}('{dateStr}')";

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

            // run.pl prints "JSON Result:" then the JSON object
            var json = ExtractJson(stdout);
            if (string.IsNullOrWhiteSpace(json))
                throw new InvalidOperationException("Could not find a valid JSON block in Prolog output.");

            var result = JsonSerializer.Deserialize<PrologResult>(json, JsonOptions)
                         ?? throw new InvalidOperationException("Invalid JSON returned by Prolog.");

            // Map to strongly-typed items (object initializer — not positional)
            var list = new List<PrologSequenceItem>(result.sequence?.Count ?? 0);
            if (result.sequence == null) return (list, result.totalDelay);
            list.AddRange(result.sequence.Select(it => new PrologSequenceItem { Name = it.name ??
                string.Empty, StartUnload = it.startUnload, EndLoad = it.endLoad, DesiredDeparture = it.desiredDeparture }));

            return (list, result.totalDelay);
        }

        /// <summary>Extract the first JSON object from stdout (start at first '{').</summary>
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
        /// Represents the result returned by the Prolog script (run.pl) in JSON format.
        /// </summary>
        private sealed class PrologResult
        {
            /// <summary>
            /// The total number of vessels in the schedule.
            /// </summary>
            public int count { get; set; }

            /// <summary>
            /// The sequence of scheduled items, in order.
            /// Can be null if no items were returned.
            /// </summary>
            public List<Item>? sequence { get; set; }

            /// <summary>
            /// Total delay of the schedule in hours.
            /// </summary>
            public int totalDelay { get; set; }
        }

        /// <summary>
        /// Represents a single item in the schedule sequence.
        /// </summary>
        private sealed class Item
        {
            /// <summary>
            /// Name of the vessel.
            /// </summary>
            public string? name { get; set; }

            /// <summary>
            /// Start hour for unloading the vessel.
            /// </summary>
            public int startUnload { get; set; }

            /// <summary>
            /// End hour for loading the vessel.
            /// </summary>
            public int endLoad { get; set; }

            /// <summary>
            /// Desired departure hour of the vessel, if specified.
            /// </summary>
            public int? desiredDeparture { get; set; }
        }
    }
}

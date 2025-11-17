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
        /// Must exist; otherwise, a <see cref="DirectoryNotFoundException"/> is thrown.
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
        /// Executes Prolog and maps the JSON into a sequence of items and total delay (in HOURS).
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

            // run.pl prints "JSON Result:" then the JSON object
            var json = ExtractJson(stdout);
            if (string.IsNullOrWhiteSpace(json))
                throw new InvalidOperationException("Could not find a valid JSON block in Prolog output.");

            var result = JsonSerializer.Deserialize<PrologResult>(json, JsonOptions)
                         ?? throw new InvalidOperationException("Invalid JSON returned by Prolog.");

            // Map to strongly-typed items (object initializer — not positional)
            var list = new List<PrologSequenceItem>(result.sequence?.Count ?? 0);
            if (result.sequence == null) return (list, result.totalDelay);
            list.AddRange(result.sequence.Select(it => new PrologSequenceItem
            {
                Name = it.name ??
                       string.Empty,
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

            // run.pl prints "JSON Result:" then the JSON object
            var json = ExtractJson(stdout);
            if (string.IsNullOrWhiteSpace(json))
                throw new InvalidOperationException("Could not find a valid JSON block in Prolog output.");

            var result = JsonSerializer.Deserialize<PrologResult>(json, JsonOptions)
                         ?? throw new InvalidOperationException("Invalid JSON returned by Prolog.");

            // Map to strongly-typed items (object initializer — not positional)
            var list = new List<PrologSequenceItem>(result.sequence?.Count ?? 0);
            if (result.sequence == null) return (list, result.totalDelay);
            list.AddRange(result.sequence.Select(it => new PrologSequenceItem
            {
                Name = it.name ??
                       string.Empty,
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
        /// <param name="date">The date for which the scheduling algorithm will be executed, formatted as yyyy-MM-dd.</param>
        /// <returns>
        /// A tuple containing:
        ///  - <see cref="IReadOnlyList{PrologSequenceItemMultipleResources}">sequence</see>: A list of scheduled vessel activities,
        ///    including details such as unload start time, load end time, ETA, desired departure, delays, and resource assignments.
        ///  - <see cref="int">totalDelayHours</see>: The total delay in hours for all vessels in the sequence.
        /// </returns>
        /// <exception cref="InvalidOperationException">
        /// Thrown if the Prolog process fails to start, returns a non-zero exit code, or if the Prolog output is invalid or incomplete.
        /// </exception>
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

            // Extract the JSON from the Prolog output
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
            /// The ETA (Estimated Time of Arrival) hour of the vessel.
            /// </summary>
            public int arrivalHour { get; set; }
            
            /// <summary>
            /// Desired departure hour of the vessel, if specified.
            /// </summary>
            public int? desiredDeparture { get; set; }
        }

        /// <summary>
        /// Represents the result of the Prolog scheduling algorithm for multiple resources.
        /// </summary>
        public class PrologResultMultipleResources
        {
            /// <summary>
            /// The date for which the schedule was computed.
            /// </summary>
            public string Date { get; set; }

            /// <summary>
            /// The total number of scheduled vessels.
            /// </summary>
            public int ScheduledVessels { get; set; }

            /// <summary>
            /// The total delay in minutes for all vessels.
            /// </summary>
            public int TotalDelayMinutes { get; set; }

            /// <summary>
            /// A list of assignments representing the details of the vessels scheduled.
            /// </summary>
            public List<Assignment> Assignments { get; set; }

            /// <summary>
            /// A list of warnings related to the scheduling process.
            /// </summary>
            public List<string> Warnings { get; set; }
        }

        /// <summary>
        /// Represents a single assignment for a vessel in the schedule.
        /// </summary>
        public class Assignment
        {
            /// <summary>
            /// The ID of the crane assigned to the vessel.
            /// </summary>
            public string CraneId { get; set; }

            /// <summary>
            /// The delay in minutes for this assignment.
            /// </summary>
            public int DelayMinutes { get; set; }

            /// <summary>
            /// The desired departure hour of the vessel.
            /// </summary>
            public int DesiredDepartureHour { get; set; }

            /// <summary>
            /// The ID of the dock where the vessel is assigned.
            /// </summary>
            public string DockId { get; set; }

            /// <summary>
            /// The end hour for the loading operation of the vessel.
            /// </summary>
            public int EndHour { get; set; }

            /// <summary>
            /// The ETA (Estimated Time of Arrival) hour of the vessel.
            /// </summary>
            public int EtaHour { get; set; }

            /// <summary>
            /// A list of staff IDs assigned to the vessel.
            /// </summary>
            public List<string> StaffIds { get; set; }

            /// <summary>
            /// The start hour for the unloading operation of the vessel.
            /// </summary>
            public int StartHour { get; set; }

            /// <summary>
            /// The ID of the storage area where the vessel is assigned.
            /// </summary>
            public string StorageId { get; set; }

            /// <summary>
            /// The ID of the vessel being assigned.
            /// </summary>
            public string VesselId { get; set; }
        }
    }
}
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace APBA_PortManagementAPI.Backend.Planning.Adapters.Prolog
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
        public async Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunAsync()
        {
            var psi = new ProcessStartInfo
            {
                FileName = _swiplPath,
                Arguments = $"-s \"{_entryFile}\" -g {_goal} -t halt",
                WorkingDirectory = _workingDir,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8
            };

            using var proc = Process.Start(psi) ?? throw new InvalidOperationException("Failed to start SWI-Prolog.");
            string stdout = await proc.StandardOutput.ReadToEndAsync();
            string stderr = await proc.StandardError.ReadToEndAsync();
            await proc.WaitForExitAsync();

            if (proc.ExitCode != 0)
                throw new InvalidOperationException($"Prolog exited with code {proc.ExitCode}. stderr: {stderr}");

            // run.pl prints "JSON Result:" then the JSON object
            string json = ExtractJson(stdout);
            if (string.IsNullOrWhiteSpace(json))
                throw new InvalidOperationException("Could not find a valid JSON block in Prolog output.");

            var result = JsonSerializer.Deserialize<PrologResult>(json, JsonOptions)
                         ?? throw new InvalidOperationException("Invalid JSON returned by Prolog.");

            // Map to strongly-typed items (object initializer — not positional)
            var list = new List<PrologSequenceItem>(result.sequence?.Count ?? 0);
            if (result.sequence != null)
            {
                foreach (var it in result.sequence)
                {
                    list.Add(new PrologSequenceItem
                    {
                        Name = it.name ?? string.Empty,
                        StartUnload = it.startUnload,
                        EndLoad = it.endLoad,
                        // may be absent in JSON => null
                        DesiredDeparture = it.desiredDeparture
                    });
                }
            }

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

        // Matches the JSON produced by run.pl
        private sealed class PrologResult
        {
            public int count { get; set; }
            public List<Item>? sequence { get; set; }
            public int totalDelay { get; set; } // hours
        }

        private sealed class Item
        {
            public string? name { get; set; }
            public int startUnload { get; set; }
            public int endLoad { get; set; }
            public int? desiredDeparture { get; set; } // ✅ new (optional)
        }
    }
}

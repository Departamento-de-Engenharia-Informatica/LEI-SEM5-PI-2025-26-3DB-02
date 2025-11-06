using System.Collections.Generic;
using System.Threading.Tasks;

namespace APBA_PortManagementAPI.Backend.Planning.Adapters.Prolog
{
    /// <summary>
    /// No-op adapter used when SWI-Prolog or the .pl files are not available.
    /// Returns an empty sequence and zero delay so the DI graph can be built in tests.
    /// </summary>
    public sealed class NullPrologSchedulerAdapter : IPrologSchedulerAdapter
    {
        public Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunAsync()
        {
            IReadOnlyList<PrologSequenceItem> empty = new List<PrologSequenceItem>();
            return Task.FromResult((empty, 0));
        }
    }
}
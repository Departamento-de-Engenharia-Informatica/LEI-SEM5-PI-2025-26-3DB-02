using System.ComponentModel.DataAnnotations;

namespace APBA_PlanningAPI.DTOs
{
    /// <summary>
    /// Public request DTO for daily scheduling.
    /// The client only specifies the target date.
    ///
    /// US 4.3.2:
    /// - The client does not select the algorithm.
    /// - The server applies an automatic selection policy internally.
    /// </summary>
    public sealed class ScheduleDailyRequestDto
    {
        /// <summary>
        /// Target day for which the schedule must be generated.
        /// </summary>
        [Required]
        public DateOnly Date { get; set; }
    }
}
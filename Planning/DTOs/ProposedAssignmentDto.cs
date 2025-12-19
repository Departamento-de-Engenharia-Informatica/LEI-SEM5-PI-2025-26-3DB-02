using System.Text.Json.Serialization;

namespace APBA_PlanningAPI.DTOs;

/// <summary>
/// Data Transfer Object representing a specific vessel relocation proposal (US 4.3.3).
/// </summary>
/// <remarks>
/// This class encapsulates the "Before and After" state for a single vessel visit,
/// allowing the Logistics Operator to compare the current assignment with the 
/// mathematically optimized suggestion.
/// </remarks>
public sealed class ProposedAssignmentDto
{
    /// <summary>
    /// The unique identifier for the specific port call/visit.
    /// </summary>
    /// <example>"Visit-FDR-001"</example>
    [JsonPropertyName("visitId")]
    public string VisitId { get; set; }

    /// <summary>
    /// The International Maritime Organization (IMO) number of the vessel.
    /// </summary>
    /// <remarks>
    /// A unique, permanent identifier for the ship that remains unchanged 
    /// regardless of ownership or name changes.
    /// </remarks>
    /// <example>"9876543"</example>
    [JsonPropertyName("vesselImo")]
    public string VesselImo { get; set; }

    /// <summary>
    /// The ID of the dock currently assigned to the vessel in the backend system.
    /// </summary>
    [JsonPropertyName("initialDock")]
    public string InitialDock { get; set; }

    /// <summary>
    /// The ID of the dock recommended by the Rebalancing Algorithm.
    /// </summary>
    /// <remarks>
    /// If <see cref="ProposedDock"/> equals <see cref="InitialDock"/>, the algorithm 
    /// determined that the current location is already optimal.
    /// </remarks>
    [JsonPropertyName("proposedDock")]
    public string ProposedDock { get; set; }
}
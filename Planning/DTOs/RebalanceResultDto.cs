using System.Text.Json.Serialization;

namespace APBA_PlanningAPI.DTOs;

/// <summary>
/// Root Data Transfer Object for the Dock Rebalancing Proposal (US 4.3.3).
/// </summary>
/// <remarks>
/// This DTO aggregates all the components of the rebalancing optimization output,
/// providing numerical KPIs, human-readable justifications, and a detailed 
/// vessel-to-dock mapping. It is the final object returned by the Planning API 
/// to the Logistics Operator.
/// </remarks>
public sealed class RebalanceResultDto
{
    /// <summary>
    /// Contains the statistical analysis and performance metrics of the optimization.
    /// </summary>
    /// <value>A <see cref="PerformanceReportDto"/> with scores and efficiency gains.</value>
    [JsonPropertyName("performance_report")]
    public PerformanceReportDto PerformanceReport { get; set; }

    /// <summary>
    /// A chronological list of logs describing the actions taken by the algorithm.
    /// </summary>
    /// <remarks>
    /// Each string contains a movement recommendation (MOVE or MAINTAIN) 
    /// followed by the technical reason for the decision (e.g., maintenance or resource density).
    /// </remarks>
    [JsonPropertyName("rebalance_actions")]
    public List<string> RebalanceActions { get; set; }

    /// <summary>
    /// The complete list of suggested vessel assignments for the port.
    /// </summary>
    /// <remarks>
    /// Provides the technical "Initial vs. Proposed" dock mapping for every 
    /// approved visit considered in the timeframe.
    /// </remarks>
    [JsonPropertyName("proposed_assignments")]
    public List<ProposedAssignmentDto> ProposedAssignments { get; set; }
}
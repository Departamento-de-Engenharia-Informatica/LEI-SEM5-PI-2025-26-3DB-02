using System.Text.Json.Serialization;

namespace APBA_PlanningAPI.DTOs;

/// <summary>
/// Represents the statistical results of a dock rebalancing optimization (US 4.3.3).
/// </summary>
/// <remarks>
/// This DTO contains the KPIs (Key Performance Indicators) used to evaluate 
/// how much the port congestion has improved by moving vessels from their 
/// original berths to the suggested optimized docks.
/// </remarks>
public sealed class PerformanceReportDto
{
    /// <summary>
    /// The mathematical congestion score calculated for the current (original) state.
    /// </summary>
    /// <remarks>
    /// Based on a quadratic formula ($Ships^2 / Cranes$), where a higher value 
    /// indicates more significant congestion and longer expected wait times.
    /// </remarks>
    [JsonPropertyName("initial_congestion_score")]
    public double InitialCongestionScore { get; set; }

    /// <summary>
    /// The projected congestion score after applying the suggested rebalancing moves.
    /// </summary>
    [JsonPropertyName("optimized_congestion_score")]
    public double OptimizedCongestionScore { get; set; }

    /// <summary>
    /// The absolute difference between the initial and optimized scores.
    /// </summary>
    /// <value>InitialCongestionScore - OptimizedCongestionScore</value>
    [JsonPropertyName("improvement_points")]
    public double ImprovementPoints { get; set; }

    /// <summary>
    /// The percentage increase in operational efficiency.
    /// </summary>
    /// <remarks>
    /// Calculated as (ImprovementPoints / InitialScore) * 100. 
    /// Provides a relative metric of the algorithm's effectiveness.
    /// </remarks>
    [JsonPropertyName("efficiency_gain_percent")]
    public double EfficiencyGainPercent { get; set; }

    /// <summary>
    /// A human-readable message summarizing the outcome of the optimization.
    /// </summary>
    /// <example>"Optimization successful. Congestion reduced."</example>
    [JsonPropertyName("status")]
    public string Status { get; set; }
}
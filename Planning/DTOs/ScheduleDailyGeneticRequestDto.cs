public sealed class ScheduleDailyGeneticRequestDto
{
    public DateOnly Date { get; set; }

    public int? PopulationSize { get; set; }
    public int? Generations { get; set; }
    public double? MutationRate { get; set; }
    public int? MaxTimeSeconds { get; set; }

    public string? Mode { get; set; }
}
namespace APBA_PortManagementAPI.Backend.Planning.Adapters
{
    /// <summary>
    /// Internal, normalized data record used by the scheduling algorithm.
    /// 
    /// It is created from <see cref="VesselVisitDto"/> objects after:
    ///  - Converting ETA/ETD timestamps to "relative hours" (0-23, 24-47, etc.)
    ///  - Converting unloading/loading minutes into whole hours
    ///  - Filtering out visits that do not belong to the selected planning day
    ///
    /// This class is NOT returned to the client and does not belong to the API
    /// layer; it is purely an internal projection used to feed the algorithm.
    /// </summary>
    public sealed record VesselJob(
        string VesselId,
        int EtaHour,            // Hour of arrival relative to start of planning day
        int DepHour,            // Hour of requested departure (also relative)
        int UnloadHours,        // Rounded unloading duration (min → hours)
        int LoadHours           // Rounded loading duration (min → hours)
    );
}
namespace APBA_PortManagementAPI.Backend.Domain.Enums
{
    /// <summary>
    /// Represents the lifecycle stages of a vessel visit or scaling request.
    /// - The status changes as the visit progresses through the workflow.
    /// - Each value corresponds to a specific state in the approval process.
    /// </summary>
    public enum Status
    {
        /// <summary>
        /// The visit has been created but is still being prepared.
        /// - Required details might still be missing.
        /// - Can still be modified by the shipping agent.
        /// </summary>
        InProgress,

        /// <summary>
        /// The visit has been submitted for review.
        /// - No further edits are allowed by the agent.
        /// - It awaits validation or a decision by the port authority.
        /// </summary>
        Submitted,

        /// <summary>
        /// The visit has been approved by the port authority.
        /// - All requirements have been met.
        /// - A dock will usually be assigned.
        /// </summary>
        Approved,

        /// <summary>
        /// The visit has been rejected by the port authority.
        /// - A justification must be provided.
        /// - The agent can review and possibly resubmit a new request.
        /// </summary>
        Rejected,

        /// <summary>
        /// The visit was cancelled after being submitted or approved.
        /// - Cancellation can be initiated by the agent or the authority.
        /// - It is no longer active or valid.
        /// </summary>
        Cancelled
    }
}
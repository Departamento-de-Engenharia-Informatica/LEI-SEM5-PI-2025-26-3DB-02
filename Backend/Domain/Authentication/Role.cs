namespace APBA_PortManagementAPI.Backend.Domain.Authentication
{
    /// <summary>
    /// Defines the system roles available within the APBA Port Management application.
    /// Each role corresponds to a distinct user profile with specific responsibilities
    /// and access permissions throughout the system.
    /// </summary>
    public enum Role
    {
        /// <summary>
        /// Represents a Port Authority Officer.
        /// <para>
        /// Responsible for reviewing and approving or rejecting vessel visit notifications,
        /// assigning docks to approved visits, and overseeing port operations to ensure
        /// compliance with safety, environmental, and operational regulations.
        /// </para>
        /// </summary>
        PortAuthorityOfficer,

        /// <summary>
        /// Represents a Shipping Agent Representative.
        /// <para>
        /// Responsible for submitting vessel visit notifications and cargo manifests
        /// for vessels they represent. They can update or cancel notifications before
        /// approval and monitor the status of approved visits.
        /// </para>
        /// </summary>
        ShippingAgentRepresentative,

        /// <summary>
        /// Represents a Logistics Operator.
        /// <para>
        /// Responsible for defining and scheduling operational tasks for approved vessel visits,
        /// managing unloading, loading, and resource allocation (e.g., cranes, trucks, yard equipment),
        /// and ensuring efficient cargo flow within port facilities.
        /// </para>
        /// </summary>
        LogisticsOperator,

        /// <summary>
        /// Represents a System Administrator.
        /// <para>
        /// Responsible for managing user accounts, configuring system parameters,
        /// and ensuring the integrity of operational data and role-based permissions.
        /// </para>
        /// </summary>
        Administrator
    }
}
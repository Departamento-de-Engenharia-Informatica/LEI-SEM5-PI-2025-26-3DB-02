using System;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    public sealed class IMO : EntityId
    {
        protected int imo { get; }



        public IMO(int imo) : base(imo)
        {
            if (imo <= 0)
                throw new ArgumentException("IMO number must be a positive integer.", nameof(imo));
        }
        
        public IMO(string numberString) : base(numberString)
        {
        }
        
        
        
        protected override object CreateFromString(string text)
        {
            if (!int.TryParse(text, out int number))
                throw new ArgumentException($"Invalid IMO number format: '{text}'", nameof(text));

            if (number <= 0)
                throw new ArgumentException("IMO number must be a positive integer.", nameof(text));

            return number;
        }
        
        public override string AsString() => imo.ToString();
    }
}
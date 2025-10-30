using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.ValueObjects
{
    /// <summary>
    /// Represents a work shift, optionally recurring over time.
    /// - Value Object (immutable, equality by value)
    /// - Supports recurrence and optional end date
    /// </summary>
    public sealed class Shift : IValueObject, IEquatable<Shift>
    {
        /// <summary>
        /// Date and time when the shift starts.
        /// </summary>
        public DateTime ShiftStart { get; }

        /// <summary>
        /// Date and time when the shift ends.
        /// </summary>
        public DateTime ShiftEnd { get; }

        /// <summary>
        /// Optional date until which the shift recurs.
        /// </summary>
        public DateTime? Until { get; }

        /// <summary>
        /// Type of recurrence (e.g., None, Daily, Weekly, Monthly).
        /// </summary>
        public Recurrence Recurrence { get; }

        /// <summary>
        /// Creates a new Shift instance with validation.
        /// </summary>
        /// <param name="shiftStart">Start date and time of the shift.</param>
        /// <param name="shiftEnd">End date and time of the shift (must be after start).</param>
        /// <param name="recurrence">Recurrence pattern (default: None).</param>
        /// <param name="until">Optional end date for the recurrence.</param>
        /// <exception cref="ArgumentException">Thrown if dates are invalid.</exception>
        public Shift(DateTime shiftStart, DateTime shiftEnd, Recurrence recurrence = Recurrence.None, DateTime? until = null)
        {
            if (shiftEnd <= shiftStart)
                throw new ArgumentException("Shift end must be after shift start.", nameof(shiftEnd));

            if (recurrence == Recurrence.None && until is not null)
                throw new ArgumentException("Until must be null when Recurrence is None.", nameof(until));

            if (recurrence == Recurrence.Weekly)
            {
                if (until is null)
                    throw new ArgumentException("Until is required for Weekly recurrence.");
                
                var min = shiftEnd.AddDays(7);
                if (until.HasValue && until.Value < min)
                    throw new ArgumentException("Until must be at least 7 days after the shift end for Weekly recurrence.", nameof(until));
            }    
            
            
            ShiftStart = shiftStart;
            ShiftEnd = shiftEnd;
            Recurrence = recurrence;
            Until = until;
        }

        /// <summary>
        /// Defines the components used for equality comparison.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return ShiftStart;
            yield return ShiftEnd;
            yield return Recurrence;
            yield return Until;
        }

        /// <summary>
        /// Checks equality with another value object.
        /// </summary>
        public bool Equals(IValueObject? other)
        {
            return other is Shift o && Equals(o);
        }

        /// <summary>
        /// Checks equality with another Shift instance.
        /// </summary>
        public bool Equals(Shift? other)
        {
            if (other is null) return false;

            using var thisValues = GetEqualityComponents().GetEnumerator();
            using var otherValues = other.GetEqualityComponents().GetEnumerator();

            while (thisValues.MoveNext() && otherValues.MoveNext())
            {
                var x = thisValues.Current;
                var y = otherValues.Current;

                if (x is null ^ y is null) return false;
                if (x is not null && !x.Equals(y)) return false;
            }

            return !thisValues.MoveNext() && !otherValues.MoveNext();
        }

        /// <summary>
        /// Compares this instance with another object.
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as IValueObject);
        
        
        public bool Overlaps(Shift other)
        {
            // helper para ranges simples
            static bool RangeOverlap(DateTime aStart, DateTime aEnd, DateTime bStart, DateTime bEnd)
                => aStart < bEnd && bStart < aEnd;

            // None vs None: simples interseção
            if (Recurrence == Recurrence.None && other.Recurrence == Recurrence.None)
                return RangeOverlap(ShiftStart, ShiftEnd, other.ShiftStart, other.ShiftEnd);

            // Weekly vs Weekly:
            if (Recurrence == Recurrence.Weekly && other.Recurrence == Recurrence.Weekly)
            {
                // Janela de datas dos ciclos (interseção tem de existir)
                var winAStart = ShiftStart.Date;
                var winAEnd   = Until!.Value.Date;
                var winBStart = other.ShiftStart.Date;
                var winBEnd   = other.Until!.Value.Date;

                if (!RangeOverlap(winAStart, winAEnd.AddDays(1), winBStart, winBEnd.AddDays(1)))
                    return false;

                // Só consideramos conflito se for o MESMO dia da semana
                if (ShiftStart.DayOfWeek != other.ShiftStart.DayOfWeek)
                    return false;

                // E se as janelas horárias do dia se sobrepõem
                var aStartTod = ShiftStart.TimeOfDay;
                var aEndTod   = ShiftEnd.TimeOfDay;
                var bStartTod = other.ShiftStart.TimeOfDay;
                var bEndTod   = other.ShiftEnd.TimeOfDay;

                return aStartTod < bEndTod && bStartTod < aEndTod;
            }

            // Weekly vs None (e vice-versa): o pontual cai num dos dias do ciclo?
            Shift weekly = Recurrence == Recurrence.Weekly ? this : other;
            Shift oneOff = Recurrence == Recurrence.None  ? this : other;

            var cycleStart = weekly.ShiftStart.Date;
            var cycleEnd   = weekly.Until!.Value.Date;
            var occursDay  = oneOff.ShiftStart.Date;

            // tem de estar dentro da janela do ciclo
            if (!(cycleStart <= occursDay && occursDay <= cycleEnd))
                return false;

            // tem de ser o mesmo dia da semana
            if (occursDay.DayOfWeek != weekly.ShiftStart.DayOfWeek)
                return false;

            // e a janela horária tem de se sobrepor
            var wStart = weekly.ShiftStart.TimeOfDay;
            var wEnd   = weekly.ShiftEnd.TimeOfDay;
            var oStart = oneOff.ShiftStart.TimeOfDay;
            var oEnd   = oneOff.ShiftEnd.TimeOfDay;

            return oStart < wEnd && wStart < oEnd;
        }
        
        /// <summary>
        /// Returns a hash code based on equality components.
        /// </summary>
        public override int GetHashCode() =>
            GetEqualityComponents().Aggregate(0, (hash, obj) => HashCode.Combine(hash, obj?.GetHashCode() ?? 0));

        /// <summary>
        /// Equality operator (==).
        /// </summary>
        public static bool operator ==(Shift? left, Shift? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=).
        /// </summary>
        public static bool operator !=(Shift? left, Shift? right) => !Equals(left, right);

        /// <summary>
        /// Returns a readable summary of the shift details.
        /// </summary>
        public override string ToString()
        {
            var untilStr = Until.HasValue ? Until.Value.ToString("u") : "N/A";
            return $"Shift: {ShiftStart:u} - {ShiftEnd:u}, Recurrence: {Recurrence}, Until: {untilStr}";
        }
    }
}
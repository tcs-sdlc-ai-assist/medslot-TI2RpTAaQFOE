using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace MedSlot.Models;

public class Clinician
{
    public Guid Id { get; set; }

    public Guid ClinicId { get; set; }

    public Guid UserId { get; set; }

    [Required]
    [StringLength(200)]
    public string Specialty { get; set; } = string.Empty;

    [StringLength(500)]
    public string Languages { get; set; } = string.Empty;

    [Precision(18, 2)]
    public decimal ConsultationFee { get; set; }

    [StringLength(2000)]
    public string Bio { get; set; } = string.Empty;

    public double AverageRating { get; set; }

    public int ReviewCount { get; set; }

    [ForeignKey(nameof(ClinicId))]
    public virtual Clinic? Clinic { get; set; }

    [ForeignKey(nameof(UserId))]
    public virtual User? User { get; set; }

    public virtual ICollection<Availability>? Availabilities { get; set; }

    public virtual ICollection<Appointment>? Appointments { get; set; }

    public virtual ICollection<Review>? Reviews { get; set; }
}

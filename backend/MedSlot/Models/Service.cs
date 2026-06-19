using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace MedSlot.Models;

public enum ServiceMode
{
    InPerson,
    Video,
    Both
}

public class Service
{
    public Guid Id { get; set; }

    public Guid ClinicId { get; set; }

    [Required]
    [StringLength(300)]
    public string Name { get; set; } = string.Empty;

    [Range(1, 480)]
    public int DurationMin { get; set; }

    [Precision(18, 2)]
    public decimal Price { get; set; }

    public ServiceMode Mode { get; set; }

    [ForeignKey(nameof(ClinicId))]
    public virtual Clinic? Clinic { get; set; }
}

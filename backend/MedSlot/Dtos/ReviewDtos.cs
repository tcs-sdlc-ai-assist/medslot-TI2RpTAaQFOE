using System.ComponentModel.DataAnnotations;

namespace MedSlot.Dtos;

public record ReviewRequest(
    [property: Required]
    [property: Range(1, 5)]
    int Rating,

    [property: Required]
    string Comment
);

public record ReviewResponse(
    Guid Id,
    Guid AppointmentId,
    Guid PatientId,
    Guid ClinicianId,
    int Rating,
    string Comment,
    bool IsModerated,
    DateTime CreatedAt,
    string? PatientName
);

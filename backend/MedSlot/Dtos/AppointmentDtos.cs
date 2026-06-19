using System.ComponentModel.DataAnnotations;
using MedSlot.Models;

namespace MedSlot.Dtos;

public record BookAppointmentRequest(
    [property: Required]
    Guid ClinicianId,

    [property: Required]
    Guid ServiceId,

    [property: Required]
    DateTime StartUtc
);

public record AppointmentResponse(
    Guid Id,
    Guid PatientId,
    Guid ClinicianId,
    Guid ServiceId,
    DateTime StartUtc,
    AppointmentStatus Status,
    Guid? PaymentId,
    DateTime CreatedAt,
    string? ClinicianName,
    string? ServiceName
);

public record RescheduleRequest(
    [property: Required]
    DateTime NewStartUtc
);

public record DashboardAppointmentResponse(
    Guid Id,
    DateTime StartUtc,
    AppointmentStatus Status,
    string ClinicianName,
    string ServiceName,
    string PatientName,
    decimal ServicePrice
);

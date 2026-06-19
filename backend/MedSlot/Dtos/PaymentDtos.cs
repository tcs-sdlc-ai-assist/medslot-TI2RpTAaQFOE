using System.ComponentModel.DataAnnotations;

namespace MedSlot.Dtos;

public record PaymentIntentRequest(
    [property: Required]
    Guid AppointmentId,

    [property: Required]
    decimal Amount,

    [property: Required]
    string Currency
);

public record PaymentIntentResponse(
    string PaymentIntentId,
    string ClientSecret,
    string Status
);

public record PaymentConfirmRequest(
    [property: Required]
    string PaymentIntentId
);

namespace MedSlot.Dtos;

public record InvoiceResponse(
    Guid Id,
    Guid AppointmentId,
    decimal Amount,
    string Currency,
    DateTime IssuedAt,
    string? PdfUrl
);

using MedSlot.Data;
using MedSlot.Dtos;
using MedSlot.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MedSlot.Services;

public class PaymentService(AppDbContext context, ILogger<PaymentService> logger) : IPaymentService
{
    public async Task<PaymentIntentResponse> CreateIntentAsync(PaymentIntentRequest request)
    {
        var appointment = await context.Appointments.FindAsync(request.AppointmentId);
        if (appointment is null)
        {
            throw new KeyNotFoundException($"Appointment {request.AppointmentId} not found.");
        }

        var intentId = Guid.NewGuid().ToString();
        var clientSecret = Guid.NewGuid().ToString();

        var payment = new Payment
        {
            Id = Guid.NewGuid(),
            AppointmentId = request.AppointmentId,
            Amount = request.Amount,
            Currency = request.Currency,
            Status = PaymentStatus.Pending,
            Gateway = "stub",
            IntentId = intentId,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        context.Payments.Add(payment);

        appointment.PaymentId = payment.Id;
        appointment.UpdatedAt = DateTime.UtcNow;

        context.AuditEntries.Add(new AuditEntry
        {
            Id = Guid.NewGuid(),
            ActorId = appointment.PatientId.ToString(),
            Action = "PaymentIntentCreated",
            Entity = nameof(Payment),
            EntityId = payment.Id.ToString(),
            AtUtc = DateTime.UtcNow,
            Details = $"Payment intent created for appointment {request.AppointmentId}. Amount: {request.Amount} {request.Currency}"
        });

        await context.SaveChangesAsync();

        logger.LogInformation(
            "Stub payment gateway: created intent {IntentId} for appointment {AppointmentId}, amount {Amount} {Currency}",
            intentId, request.AppointmentId, request.Amount, request.Currency);

        return new PaymentIntentResponse(intentId, clientSecret, PaymentStatus.Pending.ToString());
    }

    public async Task<PaymentIntentResponse> ConfirmAsync(PaymentConfirmRequest request)
    {
        var payment = await context.Payments
            .FirstOrDefaultAsync(p => p.IntentId == request.PaymentIntentId);

        if (payment is null)
        {
            throw new KeyNotFoundException($"Payment with IntentId {request.PaymentIntentId} not found.");
        }

        payment.Status = PaymentStatus.Succeeded;
        payment.UpdatedAt = DateTime.UtcNow;

        var appointment = await context.Appointments.FindAsync(payment.AppointmentId);
        if (appointment is not null)
        {
            appointment.Status = AppointmentStatus.Confirmed;
            appointment.UpdatedAt = DateTime.UtcNow;
        }

        context.AuditEntries.Add(new AuditEntry
        {
            Id = Guid.NewGuid(),
            ActorId = appointment?.PatientId.ToString() ?? "system",
            Action = "PaymentConfirmed",
            Entity = nameof(Payment),
            EntityId = payment.Id.ToString(),
            AtUtc = DateTime.UtcNow,
            Details = $"Payment {payment.IntentId} confirmed. Appointment {payment.AppointmentId} status set to Confirmed."
        });

        await context.SaveChangesAsync();

        logger.LogInformation(
            "Stub payment gateway: confirmed intent {IntentId} for appointment {AppointmentId}",
            request.PaymentIntentId, payment.AppointmentId);

        return new PaymentIntentResponse(payment.IntentId, string.Empty, PaymentStatus.Succeeded.ToString());
    }
}

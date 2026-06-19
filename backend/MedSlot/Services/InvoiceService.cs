using MedSlot.Data;
using MedSlot.Dtos;
using MedSlot.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MedSlot.Services;

public class InvoiceService(AppDbContext context, ILogger<InvoiceService> logger) : IInvoiceService
{
    public async Task<Invoice> GenerateAsync(Guid appointmentId)
    {
        var appointment = await context.Appointments
            .Include(a => a.Payment)
            .FirstOrDefaultAsync(a => a.Id == appointmentId);

        if (appointment is null)
        {
            throw new KeyNotFoundException($"Appointment {appointmentId} not found.");
        }

        if (appointment.Payment is null)
        {
            throw new InvalidOperationException($"Appointment {appointmentId} has no associated payment.");
        }

        var invoice = new Invoice
        {
            Id = Guid.NewGuid(),
            AppointmentId = appointmentId,
            Amount = appointment.Payment.Amount,
            Currency = appointment.Payment.Currency,
            IssuedAt = DateTime.UtcNow
        };

        context.Invoices.Add(invoice);
        await context.SaveChangesAsync();

        logger.LogInformation(
            "Invoice {InvoiceId} generated for appointment {AppointmentId}, amount {Amount} {Currency}",
            invoice.Id, appointmentId, invoice.Amount, invoice.Currency);

        return invoice;
    }

    public async Task<InvoiceResponse?> GetByIdAsync(Guid id)
    {
        var invoice = await context.Invoices
            .AsNoTracking()
            .FirstOrDefaultAsync(i => i.Id == id);

        if (invoice is null)
        {
            return null;
        }

        return new InvoiceResponse(
            invoice.Id,
            invoice.AppointmentId,
            invoice.Amount,
            invoice.Currency,
            invoice.IssuedAt,
            invoice.PdfUrl
        );
    }
}

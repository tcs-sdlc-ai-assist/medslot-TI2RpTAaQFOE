using MedSlot.Dtos;
using MedSlot.Models;

namespace MedSlot.Services;

public interface IInvoiceService
{
    Task<Invoice> GenerateAsync(Guid appointmentId);
    Task<InvoiceResponse?> GetByIdAsync(Guid id);
}

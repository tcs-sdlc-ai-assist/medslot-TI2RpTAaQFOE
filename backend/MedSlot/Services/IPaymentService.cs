using MedSlot.Dtos;

namespace MedSlot.Services;

public interface IPaymentService
{
    Task<PaymentIntentResponse> CreateIntentAsync(PaymentIntentRequest request);
    Task<PaymentIntentResponse> ConfirmAsync(PaymentConfirmRequest request);
}

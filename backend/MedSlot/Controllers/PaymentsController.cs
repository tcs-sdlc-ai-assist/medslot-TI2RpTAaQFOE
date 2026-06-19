using MedSlot.Dtos;
using MedSlot.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace MedSlot.Controllers;

[ApiController]
[Route("api/v1/payments")]
[Authorize]
public class PaymentsController(IPaymentService paymentService) : ControllerBase
{
    [HttpPost("intent")]
    public async Task<ActionResult<PaymentIntentResponse>> CreateIntent([FromBody] PaymentIntentRequest request)
    {
        try
        {
            var result = await paymentService.CreateIntentAsync(request);
            return Ok(result);
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new ErrorResponse(404, "Appointment not found."));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new ErrorResponse(409, ex.Message));
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [HttpPost("confirm")]
    public async Task<ActionResult<PaymentIntentResponse>> Confirm([FromBody] PaymentConfirmRequest request)
    {
        try
        {
            var result = await paymentService.ConfirmAsync(request);
            return Ok(result);
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new ErrorResponse(404, "Payment intent not found."));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new ErrorResponse(409, ex.Message));
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }
}

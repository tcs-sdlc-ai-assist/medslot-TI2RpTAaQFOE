using MedSlot.Dtos;
using MedSlot.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace MedSlot.Controllers;

[ApiController]
[Route("api/v1/invoices")]
[Authorize]
public class InvoicesController(IInvoiceService invoiceService) : ControllerBase
{
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<InvoiceResponse>> GetById(Guid id)
    {
        try
        {
            var invoice = await invoiceService.GetByIdAsync(id);
            if (invoice is null)
                return NotFound(new ErrorResponse(404, "Invoice not found."));

            return Ok(invoice);
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }
}

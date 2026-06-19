using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;

namespace MedSlot.Dtos;

public record ClinicianResponse(
    Guid Id,
    Guid ClinicId,
    string Specialty,
    string Languages,
    decimal ConsultationFee,
    string Bio,
    double AverageRating,
    int ReviewCount,
    string? UserName,
    string? UserEmail
);

public class ClinicianSearchRequest
{
    [FromQuery(Name = "specialty")]
    public string? Specialty { get; set; }

    [FromQuery(Name = "location")]
    public string? Location { get; set; }

    [FromQuery(Name = "language")]
    public string? Language { get; set; }

    [FromQuery(Name = "minFee")]
    public decimal? MinFee { get; set; }

    [FromQuery(Name = "maxFee")]
    public decimal? MaxFee { get; set; }

    [FromQuery(Name = "date")]
    public string? Date { get; set; }
}

public record SlotResponse(DateTime StartUtc, DateTime EndUtc, bool Available);

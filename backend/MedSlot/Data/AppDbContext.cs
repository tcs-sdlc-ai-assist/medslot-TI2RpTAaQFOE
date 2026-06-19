using Microsoft.EntityFrameworkCore;
using MedSlot.Models;

namespace MedSlot.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users { get; set; }
    public DbSet<Clinic> Clinics { get; set; }
    public DbSet<Clinician> Clinicians { get; set; }
    public DbSet<Service> Services { get; set; }
    public DbSet<Availability> Availabilities { get; set; }
    public DbSet<AvailabilityException> AvailabilityExceptions { get; set; }
    public DbSet<Appointment> Appointments { get; set; }
    public DbSet<Payment> Payments { get; set; }
    public DbSet<VisitNote> VisitNotes { get; set; }
    public DbSet<Invoice> Invoices { get; set; }
    public DbSet<ClinicConfig> ClinicConfigs { get; set; }
    public DbSet<Review> Reviews { get; set; }
    public DbSet<AuditEntry> AuditEntries { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // 1. Composite unique index on Appointment (ClinicianId + StartUtc)
        modelBuilder.Entity<Appointment>()
            .HasIndex(a => new { a.ClinicianId, a.StartUtc })
            .IsUnique();

        // 2. RowVersion as concurrency token
        modelBuilder.Entity<Appointment>()
            .Property(a => a.RowVersion)
            .IsRowVersion();

        // 4. Decimal precision (18, 2) for all money properties
        modelBuilder.Entity<Payment>()
            .Property(p => p.Amount)
            .HasPrecision(18, 2);

        modelBuilder.Entity<Service>()
            .Property(s => s.Price)
            .HasPrecision(18, 2);

        modelBuilder.Entity<Clinician>()
            .Property(c => c.ConsultationFee)
            .HasPrecision(18, 2);

        modelBuilder.Entity<Invoice>()
            .Property(i => i.Amount)
            .HasPrecision(18, 2);

        // 5. Store enums as strings
        modelBuilder.Entity<User>()
            .Property(u => u.Role)
            .HasConversion<string>();

        modelBuilder.Entity<Service>()
            .Property(s => s.Mode)
            .HasConversion<string>();

        modelBuilder.Entity<Appointment>()
            .Property(a => a.Status)
            .HasConversion<string>();

        modelBuilder.Entity<Payment>()
            .Property(p => p.Status)
            .HasConversion<string>();

        // --- Seed Data ---
        var adminUserId = Guid.Parse("a1b2c3d4-e5f6-7890-abcd-ef1234567890");
        var patientUserId = Guid.Parse("b2c3d4e5-f6a7-8901-bcde-f12345678901");
        var clinicianUserId = Guid.Parse("c3d4e5f6-a7b8-9012-cdef-123456789012");
        var clinicId = Guid.Parse("d4e5f6a7-b8c9-0123-defa-234567890123");
        var clinicianId = Guid.Parse("e5f6a7b8-c9d0-1234-efab-345678901234");
        var serviceId = Guid.Parse("f6a7b8c9-d0e1-2345-fabc-456789012345");

        // Pre-computed BCrypt hashes (cost 11):
        // Admin123!
        var adminHash = BCrypt.Net.BCrypt.HashPassword("Admin123!");
        // Patient123!
        var patientHash = BCrypt.Net.BCrypt.HashPassword("Patient123!");
        // Doctor123!
        var doctorHash = BCrypt.Net.BCrypt.HashPassword("Doctor123!");

        var seedDate = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        modelBuilder.Entity<User>().HasData(
            new User
            {
                Id = adminUserId,
                Email = "admin@medslot.com",
                Name = "Admin User",
                PasswordHash = adminHash,
                Role = UserRole.Admin,
                Phone = "555-0100",
                CreatedAt = seedDate
            },
            new User
            {
                Id = patientUserId,
                Email = "patient@medslot.com",
                Name = "Jane Patient",
                PasswordHash = patientHash,
                Role = UserRole.Patient,
                Phone = "555-0200",
                CreatedAt = seedDate
            },
            new User
            {
                Id = clinicianUserId,
                Email = "dr.smith@medslot.com",
                Name = "Dr. Sarah Smith",
                PasswordHash = doctorHash,
                Role = UserRole.Clinician,
                Phone = "555-0300",
                CreatedAt = seedDate
            }
        );

        modelBuilder.Entity<Clinic>().HasData(
            new Clinic
            {
                Id = clinicId,
                Name = "MedSlot Demo Clinic",
                Address = "123 Health St",
                Timezone = "America/New_York",
                WorkingHours = "Mon-Fri 09:00-17:00",
                CreatedAt = seedDate
            }
        );

        modelBuilder.Entity<Clinician>().HasData(
            new Clinician
            {
                Id = clinicianId,
                ClinicId = clinicId,
                UserId = clinicianUserId,
                Specialty = "General Practice",
                Languages = "English,Spanish",
                ConsultationFee = 150.00m,
                Bio = "Board-certified physician",
                AverageRating = 0.0,
                ReviewCount = 0
            }
        );

        modelBuilder.Entity<Service>().HasData(
            new Service
            {
                Id = serviceId,
                ClinicId = clinicId,
                Name = "General Consultation",
                DurationMin = 30,
                Price = 150.00m,
                Mode = ServiceMode.Both
            }
        );

        // Availability entries for Mon-Fri (09:00 - 17:00)
        modelBuilder.Entity<Availability>().HasData(
            new Availability
            {
                Id = Guid.Parse("a0000001-0000-0000-0000-000000000001"),
                ClinicianId = clinicianId,
                Weekday = DayOfWeek.Monday,
                StartTime = new TimeSpan(9, 0, 0),
                EndTime = new TimeSpan(17, 0, 0)
            },
            new Availability
            {
                Id = Guid.Parse("a0000002-0000-0000-0000-000000000002"),
                ClinicianId = clinicianId,
                Weekday = DayOfWeek.Tuesday,
                StartTime = new TimeSpan(9, 0, 0),
                EndTime = new TimeSpan(17, 0, 0)
            },
            new Availability
            {
                Id = Guid.Parse("a0000003-0000-0000-0000-000000000003"),
                ClinicianId = clinicianId,
                Weekday = DayOfWeek.Wednesday,
                StartTime = new TimeSpan(9, 0, 0),
                EndTime = new TimeSpan(17, 0, 0)
            },
            new Availability
            {
                Id = Guid.Parse("a0000004-0000-0000-0000-000000000004"),
                ClinicianId = clinicianId,
                Weekday = DayOfWeek.Thursday,
                StartTime = new TimeSpan(9, 0, 0),
                EndTime = new TimeSpan(17, 0, 0)
            },
            new Availability
            {
                Id = Guid.Parse("a0000005-0000-0000-0000-000000000005"),
                ClinicianId = clinicianId,
                Weekday = DayOfWeek.Friday,
                StartTime = new TimeSpan(9, 0, 0),
                EndTime = new TimeSpan(17, 0, 0)
            }
        );

        // 3. Set DeleteBehavior.Restrict on ALL foreign keys globally (MUST be last)
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            foreach (var fk in entityType.GetForeignKeys())
            {
                fk.DeleteBehavior = DeleteBehavior.Restrict;
            }
        }
    }
}

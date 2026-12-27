using Microsoft.EntityFrameworkCore;

namespace UbiCan.Api;

public class UbiCanDb(DbContextOptions<UbiCanDb> options) : DbContext(options)
{
    public DbSet<Dog> Dogs => Set<Dog>();
    public DbSet<Sighting> Sightings => Set<Sighting>();
    public DbSet<Account> Accounts => Set<Account>();
    public DbSet<VerificationCode> VerificationCodes => Set<VerificationCode>();
    public DbSet<SignInAttempts> SignInAttempts => Set<SignInAttempts>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configuration)
    {
        configuration.Properties<DogSize>().HaveConversion<string>();
        configuration.Properties<DogSex>().HaveConversion<string>();
    }

    protected override void OnModelCreating(ModelBuilder model)
    {
        // Los ids los genera el servidor, no la base de datos.
        model.Entity<Dog>().Property(dog => dog.Id).ValueGeneratedNever();
        model.Entity<Sighting>(sighting =>
        {
            sighting.Property(s => s.Id).ValueGeneratedNever();
            sighting.HasOne<Account>().WithMany().HasForeignKey(s => s.AccountId).OnDelete(DeleteBehavior.Restrict);
        });

        model.Entity<Account>(account =>
        {
            account.Property(a => a.Id).ValueGeneratedNever();
            account.HasIndex(a => a.IdCard).IsUnique();
            account.HasIndex(a => a.Phone).IsUnique();
        });
        model.Entity<VerificationCode>().HasKey(code => code.Phone);
        model.Entity<SignInAttempts>().HasKey(attempts => attempts.Phone);
    }
}

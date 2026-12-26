using Microsoft.EntityFrameworkCore;

namespace UbiCan.Api;

public class UbiCanDb(DbContextOptions<UbiCanDb> options) : DbContext(options)
{
    public DbSet<Dog> Dogs => Set<Dog>();
    public DbSet<Sighting> Sightings => Set<Sighting>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configuration)
    {
        configuration.Properties<DogSize>().HaveConversion<string>();
        configuration.Properties<DogSex>().HaveConversion<string>();
    }

    protected override void OnModelCreating(ModelBuilder model)
    {
        // Los ids los genera el servidor, no la base de datos.
        model.Entity<Dog>().Property(dog => dog.Id).ValueGeneratedNever();
        model.Entity<Sighting>().Property(sighting => sighting.Id).ValueGeneratedNever();
    }
}

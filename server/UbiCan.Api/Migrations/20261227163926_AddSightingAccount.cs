using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UbiCan.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddSightingAccount : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Los perritos registrados antes de exigir cuenta no tienen autor: se borran, con sus avistamientos.
            migrationBuilder.Sql("""DELETE FROM "Sightings"; DELETE FROM "Dogs";""");

            migrationBuilder.AddColumn<Guid>(
                name: "AccountId",
                table: "Sightings",
                type: "uuid",
                nullable: false);

            migrationBuilder.CreateIndex(
                name: "IX_Sightings_AccountId",
                table: "Sightings",
                column: "AccountId");

            migrationBuilder.AddForeignKey(
                name: "FK_Sightings_Accounts_AccountId",
                table: "Sightings",
                column: "AccountId",
                principalTable: "Accounts",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Sightings_Accounts_AccountId",
                table: "Sightings");

            migrationBuilder.DropIndex(
                name: "IX_Sightings_AccountId",
                table: "Sightings");

            migrationBuilder.DropColumn(
                name: "AccountId",
                table: "Sightings");
        }
    }
}

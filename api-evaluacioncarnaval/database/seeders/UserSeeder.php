<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'kaking.choi@cultura.gob.do'],
            [
                'name' => 'Admin Carnaval',
                'password' => Hash::make('password'),
                'role' => User::ROL_SUPERVISOR,
            ]
        );

        $judges = [
            'Ana María Henríquez',
            'Awilda Reyes',
            'Carlos Andújar',
            'Edis Sánchez',
            'Franklin Soto',
            'Henry Brito',
            'Luisa Mateo',
            'Manuel Guillén',
            'Manuela Féliz',
            'Maritza Reyes',
            'Mauricio Salomón',
            'Pedro Julio Quezada',
            'Soraya Aracena',
            'Jonathan De Oleo',
        ];

        foreach ($judges as $index => $judgeName) {
            $judgeNumber = $index + 1;
            $judgeEmail = $this->judgeEmailFromName($judgeName);

            // Migra cuentas legacy judge1..judgeN al nuevo formato nombre.apellido@carnaval.test
            User::query()
                ->where('email', "judge{$judgeNumber}@carnaval.test")
                ->where('role', User::ROL_JUDGE)
                ->update([
                    'name' => $judgeName,
                    'email' => $judgeEmail,
                    'password' => Hash::make('password'),
                    'role' => User::ROL_JUDGE,
                ]);

            User::updateOrCreate(
                ['email' => $judgeEmail],
                [
                    'name' => $judgeName,
                    'password' => Hash::make('password'),
                    'role' => User::ROL_JUDGE,
                ]
            );
        }

        $judgeEmails = collect($judges)
            ->map(fn (string $judgeName) => $this->judgeEmailFromName($judgeName))
            ->values();

        User::query()
            ->where('role', User::ROL_JUDGE)
            ->whereNotIn('email', $judgeEmails)
            ->delete();

        User::query()
            ->where('role', User::ROL_JUDGE)
            ->update(['is_president' => false]);

        User::query()
            ->where('email', $this->judgeEmailFromName('Jonathan De Oleo'))
            ->update(['is_president' => true]);

        User::updateOrCreate(
            ['email' => 'soporte@cultura.gob.do'],
            [
                'name' => 'Soporte',
                'password' => Hash::make('password'),
                'role' => User::ROL_SUPERVISOR,
            ]
        );

        User::updateOrCreate(
            ['email' => 'kenia.garcia@cultura.gob.do'],
            [
                'name' => 'Kenia Garcia',
                'password' => Hash::make('password'),
                'role' => User::ROL_SUPERVISOR,
            ]
        );

        User::updateOrCreate(
            ['email' => 'leon.campusano@cultura.gob.do'],
            [
                'name' => 'Leon Campusano',
                'password' => Hash::make('password'),
                'role' => User::ROL_SUPERVISOR,
            ]
        );

        User::updateOrCreate(
            ['email' => 'kelza.suazo@cultura.gob.do'],
            [
                'name' => 'Kelza Suazo',
                'password' => Hash::make('password'),
                'role' => User::ROL_SUPERVISOR,
            ]
        );
    }

    private function judgeEmailFromName(string $fullName): string
    {
        $tokens = collect(preg_split('/\s+/', trim($fullName)) ?: [])
            ->filter(fn ($x) => $x !== '')
            ->values();

        $firstName = (string) ($tokens->first() ?? 'jurado');
        $lastName = (string) ($tokens->last() ?? 'carnaval');

        $localPart = Str::of("{$firstName}.{$lastName}")
            ->ascii()
            ->lower()
            ->replaceMatches('/[^a-z0-9\.]+/', '')
            ->toString();

        return "{$localPart}@carnaval.test";
    }
}

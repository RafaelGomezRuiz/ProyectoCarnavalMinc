<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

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
            'Luisa Mateo Dicló',
            'Carlos Andújar',
            'Ana María Henríquez',
            'Henry Brito',
            'Edis Sánchez',
            'Soraya Aracena',
            'Awilda Reyes',
            'Manuela Féliz',
            'Jonathan De Oleo',
            'Franklin Soto',
            'Pedro Julio Quezada',
            'Manuel Guillén',
            'Maritza Reyes',
            'Mauricio Salomón',
        ];

        foreach ($judges as $index => $judgeName) {
            $judgeNumber = $index + 1;
            User::updateOrCreate(
                ['email' => "judge{$judgeNumber}@carnaval.test"],
                [
                    'name' => $judgeName,
                    'password' => Hash::make('password'),
                    'role' => User::ROL_JUDGE,
                ]
            );
        }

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
}

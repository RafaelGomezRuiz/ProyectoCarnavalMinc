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

        for ($i = 1; $i <= 15; $i++) {
            User::updateOrCreate(
                ['email' => "judge{$i}@carnaval.test"],
                [
                    'name' => "Juez {$i}",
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

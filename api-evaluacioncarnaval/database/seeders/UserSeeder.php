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
//        User::firstOrCreate(
//            ['email' => 'kaking.choi@cultura.gob.do'], // Busca un usuario con este email
//            [
//                'name' => 'Kaking Choi',
//                'password' => Hash::make('password'), // La contraseña será "password"
//
//            ]
//        );
        User::updateOrCreate(
            ['email' => 'kaking.choi@cultura.gob.do'],
            [
                'name' => 'Admin Carnaval',
                'password' => Hash::make('password!'),
                'role' => 'admin',
            ]
        );

        User::updateOrCreate(
            ['email' => 'judge1@carnaval.test'],
            [
                'name' => 'Juez 1',
                'password' => Hash::make('password!'),
                'role' => 'judge',
            ]
        );
    }
}

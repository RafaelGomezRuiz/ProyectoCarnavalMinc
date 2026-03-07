<?php

namespace Database\Seeders;

use App\Models\Province;
use Illuminate\Database\Seeder;

class ProvinceSeeder extends Seeder
{
    public function run(): void
    {
        $provinces = [
            ['name' => 'Azua', 'code' => 'AZ'],
            ['name' => 'Bahoruco', 'code' => 'BH'],
            ['name' => 'Barahona', 'code' => 'BR'],
            ['name' => 'Dajabon', 'code' => 'DJ'],
            ['name' => 'Distrito Nacional', 'code' => 'DN'],
            ['name' => 'Duarte', 'code' => 'DU'],
            ['name' => 'El Seibo', 'code' => 'ES'],
            ['name' => 'Elias Pina', 'code' => 'EP'],
            ['name' => 'Espaillat', 'code' => 'ET'],
            ['name' => 'Hato Mayor', 'code' => 'HM'],
            ['name' => 'Hermanas Mirabal', 'code' => 'HE'],
            ['name' => 'Independencia', 'code' => 'IN'],
            ['name' => 'La Altagracia', 'code' => 'AL'],
            ['name' => 'La Romana', 'code' => 'RO'],
            ['name' => 'La Vega', 'code' => 'VE'],
            ['name' => 'Maria Trinidad Sanchez', 'code' => 'MT'],
            ['name' => 'Monsenor Nouel', 'code' => 'MN'],
            ['name' => 'Monte Cristi', 'code' => 'MC'],
            ['name' => 'Monte Plata', 'code' => 'MP'],
            ['name' => 'Pedernales', 'code' => 'PD'],
            ['name' => 'Peravia', 'code' => 'PR'],
            ['name' => 'Puerto Plata', 'code' => 'PP'],
            ['name' => 'Samana', 'code' => 'SM'],
            ['name' => 'San Cristobal', 'code' => 'SC'],
            ['name' => 'San Jose de Ocoa', 'code' => 'OC'],
            ['name' => 'San Juan', 'code' => 'SJ'],
            ['name' => 'San Pedro de Macoris', 'code' => 'SP'],
            ['name' => 'Sanchez Ramirez', 'code' => 'SR'],
            ['name' => 'Santiago', 'code' => 'ST'],
            ['name' => 'Santiago Rodriguez', 'code' => 'SD'],
            ['name' => 'Santo Domingo', 'code' => 'SO'],
            ['name' => 'Valverde', 'code' => 'VA'],
        ];

        foreach ($provinces as $province) {
            Province::updateOrCreate(
                ['name' => $province['name']],
                [
                    'code' => $province['code'],
                    'is_active' => true,
                ]
            );
        }
    }
}

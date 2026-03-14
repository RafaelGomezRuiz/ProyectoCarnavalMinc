<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Criterion;
use App\Models\JudgeAssignment;
use App\Models\PresidentTieBreak;
use App\Models\Province;
use App\Models\Troupe;
use App\Models\User;
use App\Models\Vote;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CarnavalCatalogSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $this->clearCurrentData();

            $categories = $this->seedCategories();
            $this->seedTroupes($categories);
            $this->seedJudgeAssignments($categories);
        });
    }

    private function clearCurrentData(): void
    {
        PresidentTieBreak::query()->delete();
        Vote::query()->delete();
        JudgeAssignment::query()->delete();
        Troupe::query()->delete();
        Criterion::query()->whereNotNull('category_id')->delete();
        Category::query()->delete();
    }

    private function seedCategories(): array
    {
        Criterion::query()->whereNull('category_id')->delete();
        Criterion::query()->create([
            'name' => 'Visión global',
            'category_id' => null,
        ]);

        $names = [
            'Personaje Individual',
            'Individual de Fantasía',
            'Diablos Tradicionales',
            'Creatividad Popular',
            'Histórica',
            'Fantasía',
            'Diablos de Fantasía',
            'Tradicional',
            'Alibabá',
        ];

        $categories = [];
        foreach ($names as $name) {
            $category = Category::query()->create([
                'name' => $name,
                'description' => null,
                'province_id' => null,
                'is_closed' => false,
                'closed_at' => null,
                'closed_by' => null,
                'allow_vote_edit' => true,
            ]);

            $categories[$name] = $category;
        }

        return $categories;
    }

    private function seedTroupes(array $categories): void
    {
        foreach ($this->troupes() as $row) {
            Troupe::query()->create([
                'name' => $row['name'],
                'parade_number' => $row['number'],
                'category_id' => $categories[$row['category']]->id,
                'province_id' => $this->resolveProvinceId($row['province']),
                'representative' => null,
            ]);
        }
    }

    private function seedJudgeAssignments(array $categories): void
    {
        $assignments = [
            'Ana María Henríquez' => ['Individual de Fantasía', 'Histórica'],
            'Awilda Reyes' => ['Alibabá', 'Fantasía'],
            'Carlos Andújar' => ['Diablos Tradicionales', 'Tradicional'],
            'Edis Sánchez' => ['Diablos de Fantasía', 'Creatividad Popular'],
            'Franklin Soto' => ['Diablos Tradicionales', 'Personaje Individual'],
            'Henry Brito' => ['Fantasía', 'Histórica'],
            'Luisa Mateo' => ['Diablos Tradicionales', 'Alibabá', 'Creatividad Popular'],
            'Manuel Guillén' => ['Personaje Individual', 'Fantasía'],
            'Manuela Féliz' => ['Creatividad Popular', 'Alibabá'],
            'Maritza Reyes' => ['Individual de Fantasía', 'Personaje Individual'],
            'Mauricio Salomón' => ['Diablos de Fantasía', 'Individual de Fantasía'],
            'Pedro Julio Quezada' => ['Diablos de Fantasía', 'Tradicional'],
            'Soraya Aracena' => ['Histórica', 'Tradicional'],
            'Jonathan De Oleo' => array_keys($categories),
        ];

        foreach ($assignments as $judgeName => $categoryNames) {
            $judge = User::query()
                ->where('role', User::ROL_JUDGE)
                ->where('email', $this->judgeEmailFromName($judgeName))
                ->first();

            if (!$judge) {
                continue;
            }

            foreach ($categoryNames as $categoryName) {
                JudgeAssignment::query()->create([
                    'user_id' => $judge->id,
                    'category_id' => $categories[$categoryName]->id,
                ]);
            }
        }
    }

    private function resolveProvinceId(string $value): ?int
    {
        $normalized = $this->normalize($value);

        $aliases = [
            'puerto plata' => 'Puerto Plata',
            'constanza' => 'La Vega',
            'san cristobal' => 'San Cristobal',
            'santo domingo oeste' => 'Santo Domingo',
            'sto dgo oeste' => 'Santo Domingo',
            'sto dgo norte' => 'Santo Domingo',
            'santo domingo norte' => 'Santo Domingo',
            'sto dgo este' => 'Santo Domingo',
            'santo domingo este' => 'Santo Domingo',
            'distrito nacional' => 'Distrito Nacional',
            'bonao' => 'Monsenor Nouel',
            'cotuí' => 'Sanchez Ramirez',
            'cotui' => 'Sanchez Ramirez',
            'bani' => 'Peravia',
            'bani' => 'Peravia',
            'cabral barahona' => 'Barahona',
            'barahona cabral' => 'Barahona',
            'cabral' => 'Barahona',
            'hato mayor' => 'Hato Mayor',
            'haina' => 'San Cristobal',
            'dajabon' => 'Dajabon',
            'azua' => 'Azua',
            'independencia' => 'Independencia',
            'pedernales' => 'Pedernales',
            'san francisco de macoris' => 'Duarte',
            'la vega' => 'La Vega',
            'nagua' => 'Maria Trinidad Sanchez',
            'monte plata bayaguana' => 'Monte Plata',
            'bayaguana' => 'Monte Plata',
            'fantino' => 'Sanchez Ramirez',
            'monte cristi' => 'Monte Cristi',
            'montecristi' => 'Monte Cristi',
            'valverde mao' => 'Valverde',
            'valverde' => 'Valverde',
            'nizao' => 'Peravia',
            'los alcarrizos' => 'Santo Domingo',
            'san pedro de macoris' => 'San Pedro de Macoris',
            'samto domingo este' => 'Santo Domingo',
            'samana' => 'Samana',
            'miches' => 'El Seibo',
            'neiba' => 'Bahoruco',
            'san antonio de guerra' => 'Santo Domingo',
            'pimentel' => 'Duarte',
        ];

        $provinceName = $aliases[$normalized] ?? null;
        if (!$provinceName) {
            $provinceName = collect($aliases)
                ->filter(fn (string $mapped, string $alias) => str_contains($normalized, $alias))
                ->first();
        }

        if (!$provinceName) {
            return null;
        }

        return Province::query()->where('name', $provinceName)->value('id');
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

    private function normalize(string $value): string
    {
        return Str::of($value)
            ->ascii()
            ->lower()
            ->replace(['.', '–', '—', '/', ','], ' ')
            ->replaceMatches('/\s+/', ' ')
            ->trim()
            ->toString();
    }

    private function troupes(): array
    {
        return [
            ['category' => 'Personaje Individual', 'number' => 1, 'name' => 'El Reptil en Extinción', 'province' => 'Puerto Plata'],
            ['category' => 'Personaje Individual', 'number' => 2, 'name' => 'El Cuervo Grande', 'province' => 'Puerto Plata'],
            ['category' => 'Personaje Individual', 'number' => 3, 'name' => 'El Reciclado', 'province' => 'Puerto Plata'],
            ['category' => 'Personaje Individual', 'number' => 4, 'name' => 'Limé, Muñeca sin Rostro', 'province' => 'Puerto Plata'],
            ['category' => 'Personaje Individual', 'number' => 9, 'name' => 'Yagua Imperial', 'province' => 'Puerto Plata'],
            ['category' => 'Personaje Individual', 'number' => 16, 'name' => 'El Guerrero del Dragón', 'province' => 'Constanza'],
            ['category' => 'Personaje Individual', 'number' => 17, 'name' => 'Reciclaje de Botellones de Agua', 'province' => 'Constanza'],
            ['category' => 'Personaje Individual', 'number' => 18, 'name' => 'El Dragón de la Montaña (Espíritu Ecológico)', 'province' => 'Constanza'],
            ['category' => 'Personaje Individual', 'number' => 42, 'name' => 'Mi Robalagallina y mi Viejo “Que Viva el Merengue”', 'province' => 'San Cristóbal'],
            ['category' => 'Personaje Individual', 'number' => 43, 'name' => 'Robalagallina', 'province' => 'San Cristóbal'],
            ['category' => 'Personaje Individual', 'number' => 86, 'name' => 'Protección del Ojo de Horus en Carnaval', 'province' => 'Sto. Dgo. Oeste'],
            ['category' => 'Personaje Individual', 'number' => 99, 'name' => 'Recordar es Vivir', 'province' => 'Sto. Dgo. Norte'],
            ['category' => 'Personaje Individual', 'number' => 103, 'name' => 'La Reina de la Tribu', 'province' => 'Sto. Dgo. Norte'],
            ['category' => 'Personaje Individual', 'number' => 107, 'name' => 'El Tiempo Efímero', 'province' => 'Sto. Dgo. Este'],
            ['category' => 'Personaje Individual', 'number' => 110, 'name' => 'El Carrusel Reina', 'province' => 'Sto. Dgo. Este'],
            ['category' => 'Personaje Individual', 'number' => 117, 'name' => 'El Hombre de las Arañas', 'province' => 'Sto. Dgo. Este'],
            ['category' => 'Personaje Individual', 'number' => 136, 'name' => 'Róbala Gallina Tradicional', 'province' => 'Distrito Nacional'],
            ['category' => 'Personaje Individual', 'number' => 137, 'name' => 'Róbala Gallina Kikitones', 'province' => 'Distrito Nacional'],
            ['category' => 'Personaje Individual', 'number' => 138, 'name' => 'La Muere en Jeep DN', 'province' => 'Distrito Nacional'],
            ['category' => 'Personaje Individual', 'number' => 151, 'name' => 'No más Guerra', 'province' => 'Bonao'],

            ['category' => 'Individual de Fantasía', 'number' => 5, 'name' => 'El Gran Cemí', 'province' => 'Puerto Plata'],
            ['category' => 'Individual de Fantasía', 'number' => 8, 'name' => 'Taimáscaro Ancestral – Raíces Taínas', 'province' => 'Puerto Plata'],
            ['category' => 'Individual de Fantasía', 'number' => 21, 'name' => 'Fantasía de un Soldado', 'province' => 'Santiago'],
            ['category' => 'Individual de Fantasía', 'number' => 27, 'name' => 'AQUA', 'province' => 'Cotuí'],
            ['category' => 'Individual de Fantasía', 'number' => 44, 'name' => 'El Rey del Juego', 'province' => 'San Cristóbal'],
            ['category' => 'Individual de Fantasía', 'number' => 45, 'name' => 'El Príncipe Aladín', 'province' => 'San Cristóbal'],
            ['category' => 'Individual de Fantasía', 'number' => 72, 'name' => 'Fantasía del Gran Califé en Brasil', 'province' => 'Baní'],
            ['category' => 'Individual de Fantasía', 'number' => 74, 'name' => 'Tributo al Fénix (Encendido)', 'province' => 'Baní'],
            ['category' => 'Individual de Fantasía', 'number' => 75, 'name' => 'Fantasía Tropical de un Roba la Gallina', 'province' => 'Baní'],
            ['category' => 'Individual de Fantasía', 'number' => 84, 'name' => 'El Rey Alien', 'province' => 'Sto. Dgo. Oeste'],
            ['category' => 'Individual de Fantasía', 'number' => 120, 'name' => 'Fantasía de un Cazador de Lobos', 'province' => 'Sto. Dgo. Este'],
            ['category' => 'Individual de Fantasía', 'number' => 139, 'name' => 'El Gallo Guerrero', 'province' => 'Distrito Nacional'],
            ['category' => 'Individual de Fantasía', 'number' => 140, 'name' => 'Fantasía del Dios de los Renos', 'province' => 'Distrito Nacional'],
            ['category' => 'Individual de Fantasía', 'number' => 141, 'name' => 'Fantasía Rebelde', 'province' => 'Distrito Nacional'],

            ['category' => 'Diablos Tradicionales', 'number' => 6, 'name' => 'Taimáscaro', 'province' => 'Puerto Plata'],
            ['category' => 'Diablos Tradicionales', 'number' => 20, 'name' => 'Santiago es Carnaval', 'province' => 'Santiago'],
            ['category' => 'Diablos Tradicionales', 'number' => 36, 'name' => 'Dominicano Soy', 'province' => 'San Cristóbal'],
            ['category' => 'Diablos Tradicionales', 'number' => 37, 'name' => 'Diablos Taínos de San Cristóbal', 'province' => 'San Cristóbal'],
            ['category' => 'Diablos Tradicionales', 'number' => 54, 'name' => 'Los Diablos Cuatriboliaos', 'province' => 'Cabral, Barahona'],
            ['category' => 'Diablos Tradicionales', 'number' => 55, 'name' => 'Las Máscaras de la Perla del Sur', 'province' => 'Cabral, Barahona'],
            ['category' => 'Diablos Tradicionales', 'number' => 57, 'name' => 'Los Diablos de Barahona', 'province' => 'Barahona, Cabral'],
            ['category' => 'Diablos Tradicionales', 'number' => 65, 'name' => 'Los Diablos de la Banda Colorá', 'province' => 'San Juan'],
            ['category' => 'Diablos Tradicionales', 'number' => 82, 'name' => 'Las Gárgolas de Herrera', 'province' => 'Sto. Dgo. Oeste'],
            ['category' => 'Diablos Tradicionales', 'number' => 93, 'name' => 'Los Fenómenos', 'province' => 'Los Alcarrizos'],
            ['category' => 'Diablos Tradicionales', 'number' => 101, 'name' => 'La Gran Comparsa de los Guaricanos', 'province' => 'Santo Domingo Norte'],
            ['category' => 'Diablos Tradicionales', 'number' => 108, 'name' => 'Los Arahuacos', 'province' => 'Santo Domingo Este'],
            ['category' => 'Diablos Tradicionales', 'number' => 114, 'name' => 'La Revelación de los Diablos', 'province' => 'Santo Domingo Este'],
            ['category' => 'Diablos Tradicionales', 'number' => 119, 'name' => 'Los Buitres Endiablados', 'province' => 'Santo Domingo Este'],
            ['category' => 'Diablos Tradicionales', 'number' => 121, 'name' => 'Dragones de Villa María', 'province' => 'Distrito Nacional'],
            ['category' => 'Diablos Tradicionales', 'number' => 122, 'name' => 'Los Cachos de Villa Francisca', 'province' => 'Distrito Nacional'],
            ['category' => 'Diablos Tradicionales', 'number' => 123, 'name' => 'Los Moñuces del Espaillat', 'province' => 'Distrito Nacional'],

            ['category' => 'Creatividad Popular', 'number' => 10, 'name' => 'Tradición Campesina', 'province' => 'Puerto Plata'],
            ['category' => 'Creatividad Popular', 'number' => 12, 'name' => 'Los Sankyjuelos de Cabarete “Un pedacito del Atlántico', 'province' => 'Cabarete'],
            ['category' => 'Creatividad Popular', 'number' => 29, 'name' => 'Cotuí es Origen, Identidad y Evolución', 'province' => 'Cotuí'],
            ['category' => 'Creatividad Popular', 'number' => 33, 'name' => 'Mi Pueblo en Reciclaje y Carnaval', 'province' => 'San Cristóbal'],
            ['category' => 'Creatividad Popular', 'number' => 34, 'name' => 'Reciclaje en Carvanal', 'province' => 'San Cristóbal'],
            ['category' => 'Creatividad Popular', 'number' => 64, 'name' => 'San Juan es Arte y Creatividad', 'province' => 'San Juan'],
            ['category' => 'Creatividad Popular', 'number' => 67, 'name' => 'Los Zánganos y su Creencia', 'province' => 'San Juan'],
            ['category' => 'Creatividad Popular', 'number' => 77, 'name' => 'Los Pollitos de Nizao', 'province' => 'Nizao'],
            ['category' => 'Creatividad Popular', 'number' => 91, 'name' => 'Comparsa Tradicional del Barrio La Fé', 'province' => 'Los Alcarrizos'],
            ['category' => 'Creatividad Popular', 'number' => 96, 'name' => 'Alicia en el Carnaval de las Maravillas', 'province' => 'San Pedro de Macorís'],
            ['category' => 'Creatividad Popular', 'number' => 104, 'name' => 'Los Zombis', 'province' => 'Santo Domingo Norte'],
            ['category' => 'Creatividad Popular', 'number' => 106, 'name' => 'La Barquita en Sabor Quisqueya', 'province' => 'Sto. Dgo. Este'],
            ['category' => 'Creatividad Popular', 'number' => 124, 'name' => 'Los Desechables de Cristo Rey', 'province' => 'Distrito Nacional'],
            ['category' => 'Creatividad Popular', 'number' => 125, 'name' => 'Cumpleaños del Presidente', 'province' => 'Distrito Nacional'],
            ['category' => 'Creatividad Popular', 'number' => 126, 'name' => 'Los Pequeños Gigantes', 'province' => 'Distrito Nacional'],
            ['category' => 'Creatividad Popular', 'number' => 150, 'name' => 'Diablos Ecológicos de Nigua. El Diablo Viste de Trapo', 'province' => 'Nigua'],
            ['category' => 'Creatividad Popular', 'number' => 152, 'name' => 'Marta Candela en Carnaval', 'province' => 'Bonao'],

            ['category' => 'Histórica', 'number' => 7, 'name' => 'Recuerdo de una Época', 'province' => 'Puerto Plata'],
            ['category' => 'Histórica', 'number' => 23, 'name' => 'Grito de Independencia', 'province' => 'Hato Mayor'],
            ['category' => 'Histórica', 'number' => 46, 'name' => 'Haina Canta y Baila sus Personajes', 'province' => 'Haina'],
            ['category' => 'Histórica', 'number' => 50, 'name' => 'Eclipse Sagrado de Marién', 'province' => 'Dajabón'],
            ['category' => 'Histórica', 'number' => 60, 'name' => 'Cultura y Tradición Dominicana', 'province' => 'Azua'],
            ['category' => 'Histórica', 'number' => 62, 'name' => 'Los Demonios del Jefe', 'province' => 'San Juan'],
            ['category' => 'Histórica', 'number' => 69, 'name' => 'Los Guardianes del Aní', 'province' => 'Independencia'],
            ['category' => 'Histórica', 'number' => 70, 'name' => 'Las Iguanas de Pedernales', 'province' => 'Pedernales'],
            ['category' => 'Histórica', 'number' => 102, 'name' => 'Los Buloyitas de Santo Domingo Norte', 'province' => 'Santo Domingo Norte'],
            ['category' => 'Histórica', 'number' => 115, 'name' => 'Los Guardianes del Mon', 'province' => 'Samto Domingo Este'],
            ['category' => 'Histórica', 'number' => 127, 'name' => 'Sangre Africana', 'province' => 'Distrito Nacional'],
            ['category' => 'Histórica', 'number' => 128, 'name' => 'Raíces Africanas', 'province' => 'Distrito Nacional'],
            ['category' => 'Histórica', 'number' => 129, 'name' => 'Taínos y Africa', 'province' => 'Distrito Nacional'],

            ['category' => 'Fantasía', 'number' => 11, 'name' => 'Tribu Cibao', 'province' => 'Puerto Plata'],
            ['category' => 'Fantasía', 'number' => 13, 'name' => 'La Tierra Canta', 'province' => 'San Francisco de Macorís'],
            ['category' => 'Fantasía', 'number' => 15, 'name' => 'Carnaval Vegano', 'province' => 'La Vega'],
            ['category' => 'Fantasía', 'number' => 22, 'name' => 'Mixtura de Colores del Carnaval de Bonao', 'province' => 'Bonao'],
            ['category' => 'Fantasía', 'number' => 24, 'name' => 'Mar y Coco', 'province' => 'Nagua'],
            ['category' => 'Fantasía', 'number' => 26, 'name' => 'Fiesta de un Carnaval', 'province' => 'Monte Plata / Bayaguana'],
            ['category' => 'Fantasía', 'number' => 30, 'name' => 'Fantasía Hecha Carnaval', 'province' => 'Fantino'],
            ['category' => 'Fantasía', 'number' => 31, 'name' => 'Ritmo del Batey en Carnaval', 'province' => 'San Cristóbal'],
            ['category' => 'Fantasía', 'number' => 32, 'name' => 'San Cristóbal se viste de Gala, Merengue y Fantasía', 'province' => 'San Cristóbal'],
            ['category' => 'Fantasía', 'number' => 47, 'name' => 'Esencia Tropical', 'province' => 'Monte Cristi'],
            ['category' => 'Fantasía', 'number' => 48, 'name' => 'Las Musas del Roba la Gallina de José Datt', 'province' => 'Montecristi'],
            ['category' => 'Fantasía', 'number' => 51, 'name' => 'ABECHISA', 'province' => 'Valverde Mao'],
            ['category' => 'Fantasía', 'number' => 56, 'name' => 'Los Guaraguaos', 'province' => 'Barahona, Cabral'],
            ['category' => 'Fantasía', 'number' => 71, 'name' => 'Fantasía de una Tradición Califé “Brasil, Brillo y Carnaval”', 'province' => 'Baní'],
            ['category' => 'Fantasía', 'number' => 73, 'name' => 'El Renacer del Fénix de lo Tradicional a la Fantasía', 'province' => 'Baní'],
            ['category' => 'Fantasía', 'number' => 76, 'name' => 'Roba la Gallina de Baní “Fantasía Tropical', 'province' => 'Baní'],
            ['category' => 'Fantasía', 'number' => 78, 'name' => 'Carnalia', 'province' => 'Nizao'],
            ['category' => 'Fantasía', 'number' => 79, 'name' => 'Carrusel de Sueños', 'province' => 'Nizao'],
            ['category' => 'Fantasía', 'number' => 88, 'name' => 'Olé', 'province' => 'Santo Domingo Oeste'],
            ['category' => 'Fantasía', 'number' => 89, 'name' => 'Mariposas en Colores', 'province' => 'Los Alcarrizos'],
            ['category' => 'Fantasía', 'number' => 92, 'name' => 'Comparsa CDUS', 'province' => 'Los Alcarrizos'],
            ['category' => 'Fantasía', 'number' => 98, 'name' => 'Carnavalegre', 'province' => 'Santo Domingo Norte'],
            ['category' => 'Fantasía', 'number' => 111, 'name' => 'Con Sabor a Brasil', 'province' => 'Sto. Dgo. Este'],
            ['category' => 'Fantasía', 'number' => 118, 'name' => 'Fantasía y Algo Más', 'province' => 'Sto. Dgo. Este'],
            ['category' => 'Fantasía', 'number' => 142, 'name' => 'Creación Fantástica', 'province' => 'Distrito Nacional'],
            ['category' => 'Fantasía', 'number' => 143, 'name' => 'Los Burlones de San Carlos', 'province' => 'Distrito Nacional'],
            ['category' => 'Fantasía', 'number' => 144, 'name' => 'Fantasía Extrema', 'province' => 'Distrito Nacional'],

            ['category' => 'Diablos de Fantasía', 'number' => 14, 'name' => 'Fantasía Asiática', 'province' => 'Pimentel'],
            ['category' => 'Diablos de Fantasía', 'number' => 15, 'name' => 'Carnaval Vegano', 'province' => 'La Vega'],
            ['category' => 'Diablos de Fantasía', 'number' => 19, 'name' => 'Los Monstrojuelos y Diablos Cojuelos', 'province' => 'Constanza'],
            ['category' => 'Diablos de Fantasía', 'number' => 28, 'name' => 'Sol y Luna Bajo la Guardia Eterna', 'province' => 'Cotuí'],
            ['category' => 'Diablos de Fantasía', 'number' => 39, 'name' => 'Fiesta y Colorido Bajo el Mar', 'province' => 'San Cristóbal'],
            ['category' => 'Diablos de Fantasía', 'number' => 40, 'name' => 'Carnaval en Hawaii', 'province' => 'San Cristóbal'],
            ['category' => 'Diablos de Fantasía', 'number' => 41, 'name' => 'Los Chipotudos - El Carnaval de los 101 sentimientos', 'province' => 'San Cristóbal'],
            ['category' => 'Diablos de Fantasía', 'number' => 63, 'name' => 'Homenaje y Fantasía del Brujo Dominicano', 'province' => 'San Juan'],
            ['category' => 'Diablos de Fantasía', 'number' => 81, 'name' => 'Fiesta de Golosinas y Algo Más', 'province' => 'Sto. Dgo. Oeste'],
            ['category' => 'Diablos de Fantasía', 'number' => 85, 'name' => 'Los Leopardos de la Guáyiga – Orgullo de mi País', 'province' => 'Sto. Dgo. Oeste'],
            ['category' => 'Diablos de Fantasía', 'number' => 87, 'name' => 'Los Fénix de Herrera', 'province' => 'Sto. Dgo. Oeste'],
            ['category' => 'Diablos de Fantasía', 'number' => 90, 'name' => 'El Renacimiento de las Flores', 'province' => 'Los Alcarrizos'],
            ['category' => 'Diablos de Fantasía', 'number' => 116, 'name' => 'Unión Laminera – Diablos Cojuelos', 'province' => 'Sto. Dgo. Este'],
            ['category' => 'Diablos de Fantasía', 'number' => 133, 'name' => 'Los Incomparables de Villa Consuelo', 'province' => 'Distrito Nacional'],
            ['category' => 'Diablos de Fantasía', 'number' => 134, 'name' => 'Los Hijos de Grey', 'province' => 'Distrito Nacional'],
            ['category' => 'Diablos de Fantasía', 'number' => 135, 'name' => 'Los Diablos de San Carlos', 'province' => 'Distrito Nacional'],

            ['category' => 'Tradicional', 'number' => 25, 'name' => 'Diablos Cojuelo Ballenero', 'province' => 'Samaná'],
            ['category' => 'Tradicional', 'number' => 35, 'name' => 'Los Carnívoros', 'province' => 'San Cristóbal'],
            ['category' => 'Tradicional', 'number' => 49, 'name' => 'Toros y Civiles', 'province' => 'Montecristi'],
            ['category' => 'Tradicional', 'number' => 52, 'name' => 'Los Diablos Marineros de Miches', 'province' => 'Miches'],
            ['category' => 'Tradicional', 'number' => 53, 'name' => 'Los Pintaos de Barahona', 'province' => 'Barahona'],
            ['category' => 'Tradicional', 'number' => 58, 'name' => 'Cachúa de Cabral', 'province' => 'Barahona, Cabral'],
            ['category' => 'Tradicional', 'number' => 59, 'name' => 'Míster Bahoruco – Estrellas por Siempre', 'province' => 'Neiba'],
            ['category' => 'Tradicional', 'number' => 61, 'name' => 'Los Brujos de San Juan (Liborio Vive)', 'province' => 'San Juan'],
            ['category' => 'Tradicional', 'number' => 66, 'name' => 'El Arte de Cultivar la Tierra y el Merengue', 'province' => 'San Juan'],
            ['category' => 'Tradicional', 'number' => 68, 'name' => 'Espantapájaros – Musa de Cocorícamo', 'province' => 'San Juan'],
            ['category' => 'Tradicional', 'number' => 83, 'name' => 'Los Espantapájaros y los Defensores del Cultivo', 'province' => 'Sto. Dgo. Oeste'],
            ['category' => 'Tradicional', 'number' => 94, 'name' => 'Los Guloyas de San Pedro de Macorís', 'province' => 'San Pedro de Macorís'],
            ['category' => 'Tradicional', 'number' => 95, 'name' => 'Gagá en Cultura la 30', 'province' => 'San Pedro de Macorís'],
            ['category' => 'Tradicional', 'number' => 97, 'name' => 'Los Negros de la Joya', 'province' => 'San Antonio de Guerra'],
            ['category' => 'Tradicional', 'number' => 105, 'name' => 'Los Tiznaos de Hacienda Estrella', 'province' => 'Sto. Dgo. Norte'],
            ['category' => 'Tradicional', 'number' => 109, 'name' => 'Los Galleros de Los Mina', 'province' => 'Sto. Dgo. Este'],
            ['category' => 'Tradicional', 'number' => 112, 'name' => 'Los Gorilas', 'province' => 'Sto. Dgo. Este'],
            ['category' => 'Tradicional', 'number' => 130, 'name' => 'Esencia de Mi Tierra', 'province' => 'Distrito Nacional'],
            ['category' => 'Tradicional', 'number' => 131, 'name' => 'Los Palos de Villas Agrícolas', 'province' => 'Distrito Nacional'],
            ['category' => 'Tradicional', 'number' => 132, 'name' => 'El Viejevo del Swin', 'province' => 'Distrito Nacional'],

            ['category' => 'Alibabá', 'number' => 38, 'name' => 'Las Hechiceras del Mambo', 'province' => 'San Cristóbal'],
            ['category' => 'Alibabá', 'number' => 80, 'name' => 'Los Colores de la Bandera', 'province' => 'Sto. Dgo. Oeste'],
            ['category' => 'Alibabá', 'number' => 100, 'name' => 'Mi Bella Genio', 'province' => 'Sto. Dgo Norte'],
            ['category' => 'Alibabá', 'number' => 113, 'name' => 'La Gran Comparsa de Invivienda', 'province' => 'Sto. Dgo. Este'],
            ['category' => 'Alibabá', 'number' => 145, 'name' => 'Comparsa Carnaval Intergaláctico (Villa María)', 'province' => 'Distrito Nacional'],
            ['category' => 'Alibabá', 'number' => 146, 'name' => 'La Gran Comparsa de Villa Consuelo', 'province' => 'Distrito Nacional'],
            ['category' => 'Alibabá', 'number' => 147, 'name' => 'Creación y Diversión de Villa Francisca Universo Cósmico', 'province' => 'Distrito Nacional'],
            ['category' => 'Alibabá', 'number' => 148, 'name' => 'Los Abusadores de Villa Francisca', 'province' => 'Distrito Nacional'],
            ['category' => 'Alibabá', 'number' => 149, 'name' => 'Fantasía Carnavalesca', 'province' => 'Distrito Nacional'],
        ];
    }
}

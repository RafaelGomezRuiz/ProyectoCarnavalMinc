<?php


use App\Http\Controllers\Api\Admin\AdminResultsController;
use App\Http\Controllers\Api\Admin\AlbumController;
use App\Http\Controllers\Api\Admin\CategoryClosureController;
use App\Http\Controllers\Api\Admin\CategoryController;
use App\Http\Controllers\Api\Admin\CriterionController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\JudgeController;
use App\Http\Controllers\Api\Admin\MobileAccessController;
use App\Http\Controllers\Api\Admin\PhotoController;
use App\Http\Controllers\Api\Admin\ProvinceController;
use App\Http\Controllers\Api\Admin\TroupeController;
use App\Http\Controllers\Api\Admin\UserController;


use App\Http\Controllers\Api\Judge\VotingController;
use App\Http\Controllers\Api\Judge\PresidentTieBreakController;
use App\Http\Controllers\Api\Judge\PresidentReportsController;
use App\Http\Controllers\Api\Public\PublicAlbumController;
use App\Http\Controllers\Api\Public\PublicPhotoController;
use App\Http\Controllers\AuthController;
use App\Models\User;
use Illuminate\Support\Facades\Route;
use Tymon\JWTAuth\Http\Middleware\Authenticate as JwtAuthenticate;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// rutas para el login
// 👇👇👇 AÑADE ESTA RUTA 👇👇👇
Route::get('/health', function () {
    return response()->json(['status' => 'ok']);
});

// Rutas para el Panel de Administración
//Route::prefix('admin')->name('admin.')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])->middleware('mobile.access');

    Route::middleware(['jwt.auth', 'mobile.access'])->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::get('/president', function () {
            $president = User::query()
                ->where('role', 'judge')
                ->where('is_president', true)
                ->first(['id', 'name', 'email', 'role', 'is_president']);

            return response()->json(['president' => $president]);
        });
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/refresh', [AuthController::class, 'refresh']);

        Route::apiResource('usuarios', UserController::class);

         // Albums
        Route::middleware('role:admin')->prefix('admin')->group(function () {
            Route::get('/dashboard/progress', [DashboardController::class, 'progress']);
            Route::get('categories/{category}/results', [AdminResultsController::class, 'show']);

            Route::apiResource('categories', CategoryController::class);
            Route::get('/categories/{category}/judges', [CategoryController::class, 'judges']);
            Route::post('/categories/{category}/assign-judges', [CategoryController::class, 'assignJudges']);
            Route::apiResource('troupes', TroupeController::class);
            Route::apiResource('provinces', ProvinceController::class);
            Route::apiResource('criteria', CriterionController::class);

            Route::get('/judges', [JudgeController::class, 'index']);
            Route::get('/judges/voting-progress', [JudgeController::class, 'votingProgress']);
            Route::post('/judges', [JudgeController::class, 'store']);
            Route::put('/judges/{judge}', [JudgeController::class, 'update']);
            Route::patch('/judges/{judge}', [JudgeController::class, 'update']);
            Route::delete('/judges/{judge}', [JudgeController::class, 'destroy']);
            Route::get('/judges/{judge}/categories', [JudgeController::class, 'categories']);
            Route::get('/judges/{judge}/history', [JudgeController::class, 'history']);
            Route::post('/judges/{judge}/votes/override', [JudgeController::class, 'overrideVotes']);
            Route::post('/judges/{judge}/set-president', [JudgeController::class, 'setPresident']);
            Route::post('/judges/clear-president', [JudgeController::class, 'clearPresident']);
            Route::post('/judges/{judge}/assign-categories', [JudgeController::class, 'assignCategories']);
            Route::post('/judges/{judge}/reset-votes', [JudgeController::class, 'resetVotes']);
            Route::post('/judges/reset-all-votes', [JudgeController::class, 'resetAllVotes']);

            Route::post('/categories/{category}/close', [CategoryClosureController::class, 'close']);
            Route::post('/categories/close-all', [CategoryClosureController::class, 'closeAll']);
            Route::post('/categories/open-all', [CategoryClosureController::class, 'openAll']);
            Route::get('/categories/{category}/ranking', [CategoryClosureController::class, 'ranking']);
            Route::get('/categories/{category}/results', [CategoryClosureController::class, 'results']);
            Route::get('/results', [CategoryClosureController::class, 'resultsAll']);
            Route::get('/tie-breaks', [PresidentTieBreakController::class, 'index']);
            Route::post('/tie-breaks/resolve', [PresidentTieBreakController::class, 'resolve']);

            Route::get('/mobile-access/status', [MobileAccessController::class, 'status']);
            Route::post('/mobile-access/lock', [MobileAccessController::class, 'lock']);
            Route::post('/mobile-access/unlock', [MobileAccessController::class, 'unlock']);
        });

        // JUDGE
        Route::middleware('role:judge')->prefix('judge')->group(function () {
            Route::get('/my-categories', [VotingController::class, 'myCategories']);
            Route::get('/categories/{category}/troupes', [VotingController::class, 'troupesByCategory']);
            Route::get('/criteria', [VotingController::class, 'criteria']);
            Route::post('/votes/submit', [VotingController::class, 'submit']);
            Route::get('/categories/{category}/history', [VotingController::class, 'myHistory']);
            Route::get('/troupes/{troupe}/my-vote', [VotingController::class, 'myVote']);
            Route::get('/president/voting-progress', [VotingController::class, 'presidentVotingProgress']);
            Route::get('/president/tie-breaks', [PresidentTieBreakController::class, 'index']);
            Route::post('/president/tie-breaks/resolve', [PresidentTieBreakController::class, 'resolve']);
            Route::get('/reports/categories', [PresidentReportsController::class, 'categories']);
            Route::get('/reports/results', [PresidentReportsController::class, 'resultsAll']);
            Route::get('/reports/categories/{category}/results', [PresidentReportsController::class, 'resultsByCategory']);
        });


    });

//});

<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;

class ManualController extends Controller
{
    /**
     * Show the in-app user manual for tenants.
     */
    public function __invoke(): Response
    {
        return Inertia::render('manual');
    }
}

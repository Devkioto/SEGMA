<?php

namespace App\Http\Controllers;

use App\Models\CaseMaterial;
use Illuminate\Http\Request;

class CaseMaterialController extends Controller
{
    public function index(Request $request) {
        return CaseMaterial::all();
    }
}

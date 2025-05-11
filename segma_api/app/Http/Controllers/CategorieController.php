<?php

namespace App\Http\Controllers;

use App\Models\Category;
use Illuminate\Http\Request;

class CategorieController extends Controller
{
    public function index(Request $request) {
        return Category::all();
    }
}
// fonction indix provide us  id and name 
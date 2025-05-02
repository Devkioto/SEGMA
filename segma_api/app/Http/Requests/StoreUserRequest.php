<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreUserRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'email' => 'required|email|unique:users,email',
            'password' => 'required|confirmed|min:8',
            'first_name' => 'required|string',
            'last_name' => 'required|string',
            'title' => 'required|in:Mr,Mrs,Ms,Dr',
            'birth_date' => 'required|date',
            'country_region' => 'required|string',
            'language' => 'required|string',
            'profile_img' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'email.required' => 'Email is required.',
            'email.email' => 'Email must be a valid email address.',
            'email.unique' => 'Email already exists.',
            'password.required' => 'Password is required.',
            'password.confirmed' => 'Password confirmation does not match.',
            'password.min' => 'Password must be at least 8 characters.',
            'first_name.required' => 'First name is required.',
            'last_name.required' => 'Last name is required.',
            'title.required' => 'Title is required.',
            'title.in' => 'Title must be one of the following: Mr, Mrs, Ms, Dr.',
            'birth_date.required' => 'Birth date is required.',
            'birth_date.date' => 'Birth date must be a valid date.',
            'country_region.required' => 'Country/Region is required.',
            'language.required' => 'Language is required.',
            'profile_img.image' => 'Profile image must be an image.',
            'profile_img.mimes' => 'Profile image must be a file of type: jpeg, png, jpg, gif.',
            'profile_img.max' => 'Profile image may not be greater than 2048 kilobytes.',
        ];
    }
}

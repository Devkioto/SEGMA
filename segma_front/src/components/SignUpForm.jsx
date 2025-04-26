import React, { useState } from "react";
import "./SignUpForm.css";
import Layout from "./Layout";
export default function SignupForm() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    title: "",
    firstName: "",
    lastName: "",
    day: "",
    month: "",
    year: "",
    country: "",
    language: "",
    newsletter: false,
    terms: false,
    privacy: false,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log(formData);
  };

  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i);

  return (
      <>
      <Layout>
      <div className="flex flex-col items-center justify-center min-h-screen bg-white px-4 py-20">
      <h1 className="text-red-600 text-4xl font-light mb-10 tracking-widest">SIGN UP</h1>
      <form onSubmit={handleSubmit} className="w-full max-w-2xl space-y-5">
        <input type="email" name="email" placeholder="Email*" required onChange={handleChange} className="border border-gray-300 rounded px-4 py-3 w-full text-sm placeholder-gray-500" />
        <input type="password" name="password" placeholder="Password *" required onChange={handleChange} className="border border-gray-300 rounded px-4 py-3 w-full text-sm placeholder-gray-500" />
        <input type="password" name="confirmPassword" placeholder="Confirm Password *" required onChange={handleChange} className="border border-gray-300 rounded px-4 py-3 w-full text-sm placeholder-gray-500" />

        <select name="title" required onChange={handleChange} className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500">
          <option value="">Title *</option>
          <option>Mr</option>
          <option>Ms</option>
          <option>Mrs</option>
        </select>

        <div className="flex gap-4">
          <input type="text" name="firstName" placeholder="First name *" required onChange={handleChange} className="border border-gray-300 rounded px-4 py-3 w-full text-sm placeholder-gray-500" />
          <input type="text" name="lastName" placeholder="Last Name *" required onChange={handleChange} className="border border-gray-300 rounded px-4 py-3 w-full text-sm placeholder-gray-500" />
        </div>

        <label className="text-xs text-gray-600">Date of Birth</label>
        <div className="flex gap-4">
          <select name="day" required onChange={handleChange} className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500">
            <option value="">Day</option>
            {days.map((day) => <option key={day}>{day}</option>)}
          </select>
          <select name="month" required onChange={handleChange} className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500">
            <option value="">Month</option>
            {months.map((month, i) => <option key={i}>{month}</option>)}
          </select>
          <select name="year" required onChange={handleChange} className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500">
            <option value="">Year</option>
            {years.map((year) => <option key={year}>{year}</option>)}
          </select>
        </div>

        <select name="country" required onChange={handleChange} className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500">
          <option value="">Country/Region *</option>
          <option>USA</option>
          <option>UK</option>
          <option>Canada</option>
        </select>

        <select name="language" required onChange={handleChange} className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500">
          <option value="">Select your language *</option>
          <option>English</option>
          <option>French</option>
          <option>Spanish</option>
        </select>

        <div className="flex items-start gap-3 checkbox-wrapper-2">
          <input type="checkbox" name="newsletter" onChange={handleChange} className="sc-gJwTLC ikxBAC" />
          <label className="text-sm">I agree that OMEGA sends me its newsletter via email and consent that OMEGA processes my personal data for this purpose. I confirm to have read and understood the <a href="#" className="font-semibold underline">Privacy Notice</a>.</label>
        </div>

        <div className="flex items-start gap-3 checkbox-wrapper-2">
          <input type="checkbox" name="terms" required onChange={handleChange} className="sc-gJwTLC ikxBAC" />
          <label className="text-sm">Accept <span className="font-bold">Terms of Use*</span> to create a My OMEGA account</label>
        </div>

        <div className="flex items-start gap-3 checkbox-wrapper-2">
          <input type="checkbox" name="privacy" required onChange={handleChange} className="sc-gJwTLC ikxBAC" />
          <label className="text-sm">I have read the <span className="font-bold">Privacy notice*</span></label>
        </div>

        <div className="flex justify-center pt-4 ">
          <button type="submit" className=" w-full bg-white border border-gray-300 text-black px-10 py-3 rounded text-sm tracking-wide shadow hover:shadow-md">SUBMIT</button>
        </div>
      </form>


    </div>
      </Layout>
      
      </>

  );
}

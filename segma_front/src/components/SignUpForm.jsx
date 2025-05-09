import React, { useState } from "react";
import "./SignUpForm.css";
import Layout from "./Layout";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { register } from "../services/authApi";
import { useUser } from "../hooks/useUser";
import useFeedback from "../hooks/useFeedback";

export default function SignupForm() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    password_confirmation: "",
    title: "",
    first_name: "",
    last_name: "",
    birth_date: "",
    country_region: "",
    language: "",
    newsletter: false,
    terms: false,
    privacy: false,
  });
  const navigate = useNavigate();
  const [birthDateParts, setBirthDateParts] = useState({
    day: "",
    month: "",
    year: "",
  });
  const { updateUser } = useUser();
  const { triggerFeedback } = useFeedback();
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === "checkbox" ? checked : value;

    if (["day", "month", "year"].includes(name)) {
      const updatedParts = {
        ...birthDateParts,
        [name]: newValue,
      };

      setBirthDateParts(updatedParts);

      const { day, month, year } = updatedParts;
      if (day && month && year) {
        const monthNumber = new Date(`${month} 1`).getMonth() + 1;
        const formattedDate = `${year}-${String(monthNumber).padStart(
          2,
          "0"
        )}-${String(day).padStart(2, "0")}`;
        setFormData((prev) => ({
          ...prev,
          birth_date: formattedDate,
        }));
      }

      return; // Don't update formData with day/month/year
    }

    setFormData((prev) => ({
      ...prev,
      [name]: newValue,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const user = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        password: formData.password,
        password_confirmation: formData.password_confirmation,
        title: formData.title,
        birth_date: formData.birth_date,
        country_region: formData.country_region,
        language: formData.language,
      };
      const res = await register(user);
      if (res.status === 200) {
        const { logged_user } = res.data.user;
        console.log("User registered successfully:", logged_user);
        updateUser(logged_user);
        navigate("/", { replace: true });
      } else {
        triggerFeedback({
          message: "Registration failed. Please try again.",
          type: "error",
        });
      }
    } catch (error) {
      console.error("Registration error:", error);
      triggerFeedback({
        message: "An error occurred during registration.",
        type: "error",
      });
    }
  };

  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i);

  return (
    <Layout>
      <div className="flex flex-col items-center justify-center min-h-screen bg-white px-4 py-20">
        <h1 className="text-red-600 text-4xl font-light mb-10 tracking-widest">
          SIGN UP
        </h1>
        <form onSubmit={handleSubmit} className="w-full max-w-2xl space-y-5">
          <input
            type="email"
            name="email"
            placeholder="Email*"
            required
            onChange={handleChange}
            className="border border-gray-300 rounded px-4 py-3 w-full text-sm placeholder-gray-500 focus:outline-[#C40D2E]"
          />
          <input
            type="password"
            name="password"
            placeholder="Password *"
            autoComplete="new-password"
            required
            onChange={handleChange}
            className="border border-gray-300 rounded px-4 py-3 w-full text-sm placeholder-gray-500 focus:outline-[#C40D2E]"
          />
          <input
            type="password"
            name="password_confirmation"
            placeholder="Confirm Password *"
            autoComplete="new-password"
            required
            onChange={handleChange}
            className="border border-gray-300 rounded px-4 py-3 w-full text-sm placeholder-gray-500 focus:outline-[#C40D2E]"
          />

          <select
            name="title"
            required
            onChange={handleChange}
            className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500 focus:outline-[#C40D2E]">
            <option value="">Title *</option>
            <option value="Mr">Mr </option>
            <option value="Ms">Ms </option>
            <option value="Mrs">Mrs</option>
          </select>

          <div className="flex gap-4">
            <input
              type="text"
              name="first_name"
              placeholder="First name *"
              required
              onChange={handleChange}
              className="border border-gray-300 rounded px-4 py-3 w-full text-sm placeholder-gray-500 focus:outline-[#C40D2E]"
            />
            <input
              type="text"
              name="last_name"
              placeholder="Last Name *"
              required
              onChange={handleChange}
              className="border border-gray-300 rounded px-4 py-3 w-full text-sm placeholder-gray-500 focus:outline-[#C40D2E]"
            />
          </div>

          <label className="text-xs text-gray-600">Date of Birth</label>
          <div className="flex gap-4">
            <select
              name="day"
              required
              onChange={handleChange}
              className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500 focus:outline-[#C40D2E]">
              <option value="">Day</option>
              {days.map((day) => (
                <option key={day}>{day}</option>
              ))}
            </select>
            <select
              name="month"
              required
              onChange={handleChange}
              className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500 focus:outline-[#C40D2E]">
              <option value="">Month</option>
              {months.map((month, i) => (
                <option key={i}>{month}</option>
              ))}
            </select>
            <select
              name="year"
              required
              onChange={handleChange}
              className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500 focus:outline-[#C40D2E]">
              <option value="">Year</option>
              {years.map((year) => (
                <option key={year}>{year}</option>
              ))}
            </select>
          </div>

          <select
            name="country_region"
            required
            onChange={handleChange}
            className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500 focus:outline-[#C40D2E]">
            <option value="">Country/Region *</option>
            <option>USA</option>
            <option>UK</option>
            <option>Canada</option>
          </select>

          <select
            name="language"
            required
            onChange={handleChange}
            className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500 focus:outline-[#C40D2E]">
            <option value="">Select your language *</option>
            <option>English</option>
            <option>French</option>
            <option>Spanish</option>
          </select>

          <div className="flex items-start gap-3 checkbox-wrapper-2">
            <input
              type="checkbox"
              name="newsletter"
              onChange={handleChange}
              className="sc-gJwTLC ikxBAC"
            />
            <label className="text-sm">
              I agree that SEGMA sends me its newsletter via email and consent
              that SEGMA processes my personal data for this purpose. I confirm
              to have read and understood the
              <a href="#" className="font-semibold underline">
                Privacy Notice
              </a>
              .
            </label>
          </div>

          <div className="flex items-start gap-3 checkbox-wrapper-2">
            <input
              type="checkbox"
              name="terms"
              required
              onChange={handleChange}
              className="sc-gJwTLC ikxBAC"
            />
            <label className="text-sm">
              Accept <span className="font-bold">Terms of Use*</span> to create
              a My SEGMA account
            </label>
          </div>

          <div className="flex items-start gap-3 checkbox-wrapper-2">
            <input
              type="checkbox"
              name="privacy"
              required
              onChange={handleChange}
              className="sc-gJwTLC ikxBAC"
            />
            <label className="text-sm">
              I have read the <span className="font-bold">Privacy notice*</span>
            </label>
          </div>

          <div className="flex flex-col  items-center gap-1.5 pt-4 ">
            <button
              type="submit"
              disabled={!formData.terms}
              className=" w-full bg-white border border-gray-300 text-black px-10 py-3 rounded text-sm tracking-wide shadow hover:shadow-md cursor-pointer transition duration-200 ease-in-out hover:bg-[#C40D2E] hover:text-white focus:outline-none focus:ring-2 focus:ring-[#C40D2E] focus:ring-opacity-50">
              SUBMIT
            </button>
            <Link
              to="/myprofile"
              className=" w-full bg-white border border-gray-300 text-black text-center px-10 py-3 rounded text-sm tracking-wide shadow hover:shadow-md cursor-pointer transition duration-200 ease-in-out hover:border-[#C40D2E] hover:text-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E] focus:ring-opacity-50">
              LOGIN
            </Link>
          </div>
        </form>
      </div>
    </Layout>
  );
}

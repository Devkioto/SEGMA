import React, { useState, useEffect } from "react";
import "./SignUpForm.css";
import Layout from "./Layout";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../services/authApi";
import { useUser } from "../hooks/useUser";
import useFeedback from "../hooks/useFeedback";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser } from "@fortawesome/free-solid-svg-icons";

export default function SignupForm() {
  const [profileImg, setProfileImg] = useState(null);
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
    profile_img: "",
    newsletter: false,
    terms: false,
    privacy: false,
  });
  const [birthDateParts, setBirthDateParts] = useState({
    day: "",
    month: "",
    year: "",
  });

  const navigate = useNavigate();
  const { updateUser } = useUser();
  const { triggerFeedback } = useFeedback();

  // Sync profile image to form data
  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      profile_img: profileImg,
    }));
  }, [profileImg]);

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

      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: newValue,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileImg(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.password_confirmation) {
      return triggerFeedback({
        message: "Passwords do not match.",
        type: "error",
      });
    }

    try {
      const formPayload = new FormData();

      for (const key in formData) {
        if (formData[key] !== undefined && formData[key] !== null) {
          formPayload.append(key, formData[key]);
        }
      }

      if (profileImg) {
        formPayload.append("profile_img", profileImg);
      }

      const res = await register(formPayload);

      if (res.status === 200) {
        updateUser(res.data.user);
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
          <div className="flex flex-col items-center gap-4">
            <input
              id="profileUpload"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
            <label htmlFor="profileUpload" className="cursor-pointer">
              {profileImg ? (
                <img
                  src={URL.createObjectURL(profileImg)}
                  alt="Profile Preview"
                  className="w-24 h-24 rounded-full object-center object-cover border border-gray-300"
                />
              ) : (
                <div className="w-24 h-24 flex items-center justify-center rounded-full bg-gray-100 border border-gray-300 hover:bg-gray-200">
                  <FontAwesomeIcon
                    icon={faUser}
                    className="text-gray-400 text-3xl"
                  />
                </div>
              )}
            </label>
          </div>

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
            <option value="Mr">Mr</option>
            <option value="Ms">Ms</option>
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
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
            <select
              name="month"
              required
              onChange={handleChange}
              className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500 focus:outline-[#C40D2E]">
              <option value="">Month</option>
              {months.map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
            <select
              name="year"
              required
              onChange={handleChange}
              className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500 focus:outline-[#C40D2E]">
              <option value="">Year</option>
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <select
            name="country_region"
            required
            onChange={handleChange}
            className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500 focus:outline-[#C40D2E]">
            <option value="">Country/Region *</option>
            <option value="USA">USA</option>
            <option value="UK">UK</option>
            <option value="Canada">Canada</option>
          </select>

          <select
            name="language"
            required
            onChange={handleChange}
            className="border border-gray-300 rounded px-4 py-3 w-full text-sm text-gray-500 focus:outline-[#C40D2E]">
            <option value="">Select your language *</option>
            <option value="English">English</option>
            <option value="French">French</option>
            <option value="Spanish">Spanish</option>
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

          <div className="flex flex-col items-center gap-1.5 pt-4">
            <button
              type="submit"
              disabled={!formData.terms || !formData.privacy}
              className="w-full bg-white border border-gray-300 text-black px-10 py-3 rounded text-sm tracking-wide shadow hover:shadow-md transition duration-200 ease-in-out hover:bg-[#C40D2E] hover:text-white focus:outline-none focus:ring-2 focus:ring-[#C40D2E] focus:ring-opacity-50">
              SUBMIT
            </button>
            <Link
              to="/myprofile"
              className="w-full bg-white border border-gray-300 text-black text-center px-10 py-3 rounded text-sm tracking-wide shadow hover:shadow-md transition duration-200 ease-in-out hover:border-[#C40D2E] hover:text-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E] focus:ring-opacity-50">
              LOGIN
            </Link>
          </div>
        </form>
      </div>
    </Layout>
  );
}

import React, { useState } from "react";
import { Link } from "react-router-dom";

const Signin = ({ classname }) => {
    const [authMode, setAuthMode] = useState("login");
    const [signupRole, setSignupRole] = useState('student');

    // Controlled inputs for signin and signup
    const [signinEmailOrUsername, setSigninEmailOrUsername] = useState('');
    const [signinPassword, setSigninPassword] = useState('');

    const [signupName, setSignupName] = useState('');
    const [signupUsn, setSignupUsn] = useState('');
    const [signupAge, setSignupAge] = useState('');
    const [signupPhone, setSignupPhone] = useState('');
    const [signupUsername, setSignupUsername] = useState('');
    const [signupEmail, setSignupEmail] = useState('');
    const [signupPassword, setSignupPassword] = useState('');
    const [signupRetype, setSignupRetype] = useState('');
    const [signupFacultyCourse, setSignupFacultyCourse] = useState('');

    const handleSignup = async () => {
        const role = signupRole; // 'faculty' or 'student'
        
        if (role === 'faculty') {
            // Faculty signup
            const username = signupUsername?.trim();
            const email = signupEmail?.trim();
            const password = signupPassword;
            const retypePassword = signupRetype;

            if (password !== retypePassword) {
                alert("Passwords do not match!");
                return;
            }

            try {
                const facultyCourse = signupFacultyCourse?.trim() || undefined;
                const response = await fetch("http://localhost:5001/signup", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ username, email, password, course: facultyCourse }),
                });

                const data = await response.json();
                if (response.ok) {
                    // store token and redirect
                    if (data.token) localStorage.setItem('authToken', data.token);
                    alert("Faculty signup successful!");
                    window.location.href = '/dashboard';
                } else {
                    alert(data.message || 'Faculty signup failed');
                }
            } catch (err) {
                alert("Something went wrong!");
                console.error(err);
            }
        } else {
            // Student signup -> create student record
            const name = signupName?.trim();
            const usn = signupUsn?.trim();
            const age = signupAge?.trim();
            const phone = signupPhone?.trim();

            console.log('State values at signup:', { signupName, signupUsn, signupAge, signupPhone });
            console.log('Trimmed values:', { name, usn, age, phone });

            if (!name || !usn || !age || !phone) {
                console.error('Missing fields detected:', { name: !name, usn: !usn, age: !age, phone: !phone });
                alert('Please fill all student details');
                return;
            }

            console.log('Signing up student with:', { name, usn, age, phone });

            try {
                const response = await fetch('http://localhost:5001/api/students', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, usn, age, phone })
                });

                const data = await response.json();
                if (response.ok) {
                    if (data.token) localStorage.setItem('authToken', data.token);
                    alert('Student registered successfully!');
                    window.location.href = '/student-dashboard';
                } else {
                    console.error('Server response:', data);
                    alert(data.message || 'Failed to register student');
                }
            } catch (err) {
                alert("Something went wrong!");
                console.error(err);
            }
        }
    };

    const handleSignin = async () => {
        const emailOrUsername = signinEmailOrUsername?.trim();
        const password = signinPassword;

        try {
            const response = await fetch("http://localhost:5001/signin", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: emailOrUsername,
                    password,
                }),
            });

            const data = await response.json();
            if (response.ok) {
                if (data.token) localStorage.setItem('authToken', data.token);
                alert("Signin successful!");
                window.location.href = "/dashboard";
            } else {
                alert(data.message || 'Signin failed');
            }
        } catch (err) {
            alert("Signin failed!");
            console.error(err);
        }
    };


    return (
        <div className="mx-auto flex h-screen max-w-lg flex-col md:max-w-none md:flex-row md:pr-10">
            <div className="max-w-[50rem] rounded-3xl bg-gradient-to-t from-blue-700 via-blue-700 to-blue-600 px-4 py-10 text-white sm:px-10 md:m-6 md:mr-8">
                <p className="mb-20 font-bold tracking-wider">Attendance Panel</p>
                <p className="mb-4 text-3xl font-bold md:text-4xl md:leading-snug">
                    Welcome to <br />
                    <span className="text-yellow-300">FaceCheck</span>
                </p>
                <p className="mb-28 font-semibold leading-relaxed text-gray-200">
Admin Panel
                </p>
                <div className="bg-blue-600/80 rounded-2xl px-6 py-8">
                    <p className="mb-3 text-gray-200">
                    "An Admin Panel for the Attendance Management System, designed to efficiently track and manage student data."
                    </p>
                    <div className="flex items-center">

                        <p className="">
                            <strong className="block text-yellow-300 font-medium">Department Of Computer Science</strong>
                            <span className="text-xs text-gray-200"> FaceCheck </span>
                        </p>
                    </div>
                </div>
            </div>
            <div className="w-full flex items-center justify-center">


                <div className="px-4 py-20 mt-0 ">
                    <h2 className="mb-2 text-3xl font-bold">{authMode === "login" ? "Sign In" : "Sign Up"}</h2>
                    <p className="mb-1 font-medium text-gray-500">Select Mode</p>

                    <div className="mb-6 flex flex-col gap-y-2 gap-x-4 lg:flex-row">
                        <div
                            onClick={() => setAuthMode("login")}
                            className={`relative flex w-56 items-center justify-center rounded-xl px-4 py-3 font-medium cursor-pointer ${authMode === "login" ? "bg-blue-200 text-blue-800" : "bg-gray-50 text-gray-700"
                                }`}
                        >
                            <span>Login</span>
                        </div>
                        <div
                            onClick={() => setAuthMode("signup")}
                            className={`relative flex w-56 items-center justify-center rounded-xl px-4 py-3 font-medium cursor-pointer ${authMode === "signup" ? "bg-blue-200 text-blue-800" : "bg-gray-50 text-gray-700"
                                }`}
                        >
                            <span>Signup</span>
                        </div>
                    </div>

                    {authMode === "login" ? (
                        <>
                            <p className="mb-1 font-medium text-gray-500">Email</p>
                            <div className="mb-4">
                                <input
                                    type="text"
                                    id="signin-email"
                                    value={signinEmailOrUsername}
                                    onChange={(e) => setSigninEmailOrUsername(e.target.value)}
                                    className="w-full rounded-md border-2 border-gray-300 px-4 py-2"
                                    placeholder="Enter your email or username"
                                    required
                                />
                            </div>
                            <p className="mb-1 font-medium text-gray-500">Password</p>
                            <div className="mb-4">
                                <input
                                    type="password"
                                    id="signin-password"
                                    value={signinPassword}
                                    onChange={(e) => setSigninPassword(e.target.value)}
                                    className="w-full rounded-md border-2 border-gray-300 px-4 py-2"
                                    placeholder="Enter your password"
                                    required
                                />
                            </div>
                            <button
                                onClick={handleSignin}
                                className="w-full rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 px-8 py-3 font-bold text-white transition-all hover:opacity-90 hover:shadow-lg"
                            >
                                Sign In
                            </button>
                        </>
                    ) : (
                        <>
                            <p className="mb-1 font-medium text-gray-500">Register As</p>
                            <div className="mb-4">
                                <select id="signup-role" value={signupRole} onChange={(e) => setSignupRole(e.target.value)} className="w-full rounded-md border-2 border-gray-300 px-4 py-2">
                                    <option value="faculty">Faculty</option>
                                    <option value="student">Student</option>
                                </select>
                            </div>

                            {/* Student-specific signup fields (shown for students) */}
                            {signupRole === 'student' && (
                                <div id="student-fields" className="space-y-2">
                                <p className="mb-1 font-medium text-gray-500">Full Name</p>
                                <div className="mb-4">
                                    <input type="text" id="signup-name" value={signupName} onChange={(e) => setSignupName(e.target.value)} className="w-full rounded-md border-2 border-gray-300 px-4 py-2" placeholder="Student full name" />
                                </div>
                                <p className="mb-1 font-medium text-gray-500">USN</p>
                                <div className="mb-4">
                                    <input type="text" id="signup-usn" value={signupUsn} onChange={(e) => setSignupUsn(e.target.value)} className="w-full rounded-md border-2 border-gray-300 px-4 py-2" placeholder="Student USN" />
                                </div>
                                <p className="mb-1 font-medium text-gray-500">Age</p>
                                <div className="mb-4">
                                    <input type="text" id="signup-age" value={signupAge} onChange={(e) => setSignupAge(e.target.value)} className="w-full rounded-md border-2 border-gray-300 px-4 py-2" placeholder="Age" />
                                </div>
                                {/* course removed from registration; students will add courses after first login */}
                                <p className="mb-1 font-medium text-gray-500">Phone</p>
                                <div className="mb-4">
                                    <input type="text" id="signup-phone" value={signupPhone} onChange={(e) => setSignupPhone(e.target.value)} className="w-full rounded-md border-2 border-gray-300 px-4 py-2" placeholder="Phone" />
                                </div>
                            </div>
                            )}

                            {signupRole === 'faculty' && (
                                <>
                                    <p className="mb-1 font-medium text-gray-500">Faculty Course (optional)</p>
                                    <div className="mb-4">
                                        <input type="text" id="signup-faculty-course" value={signupFacultyCourse} onChange={(e) => setSignupFacultyCourse(e.target.value)} className="w-full rounded-md border-2 border-gray-300 px-4 py-2" placeholder="Course (e.g. Java, Python)" />
                                    </div>
                                </>
                            )}
                            <p className="mb-1 font-medium text-gray-500">Username</p>
                            <div className="mb-4">
                                <input
                                    type="text"
                                    id="signup-username"
                                    value={signupUsername}
                                    onChange={(e) => setSignupUsername(e.target.value)}
                                    className="w-full rounded-md border-2 border-gray-300 px-4 py-2"
                                    placeholder="Enter your username"
                                />
                            </div>
                            <p className="mb-1 font-medium text-gray-500">Email</p>
                            <div className="mb-4">
                                <input
                                    type="email"
                                    id="signup-email"
                                    value={signupEmail}
                                    onChange={(e) => setSignupEmail(e.target.value)}
                                    className="w-full rounded-md border-2 border-gray-300 px-4 py-2"
                                    placeholder="Enter your email"
                                />
                            </div>
                            <p className="mb-1 font-medium text-gray-500">Password</p>
                            <div className="mb-4">
                                <input
                                    type="password"
                                    id="signup-password"
                                    value={signupPassword}
                                    onChange={(e) => setSignupPassword(e.target.value)}
                                    className="w-full rounded-md border-2 border-gray-300 px-4 py-2"
                                    placeholder="Enter your password"
                                    required
                                />
                            </div>
                            <p className="mb-1 font-medium text-gray-500">Retype Password</p>
                            <div className="mb-4">
                                <input
                                    type="password"
                                    id="signup-retype"
                                    value={signupRetype}
                                    onChange={(e) => setSignupRetype(e.target.value)}
                                    className="w-full rounded-md border-2 border-gray-300 px-4 py-2"
                                    placeholder="Retype your password"
                                    required
                                />
                            </div>
                            <button onClick={handleSignup} className="w-full rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 px-8 py-3 font-bold text-white transition-all hover:opacity-90 hover:shadow-lg">
                                Sign Up
                            </button>
                        </>
                    )}
                    
                </div>
            </div>
        </div>
    );
};

export default Signin;

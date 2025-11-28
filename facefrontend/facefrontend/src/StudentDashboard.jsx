import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

// Simple inline ProfileCompletion component
function ProfileCompletion({ onSave }) {
  const [coursesText, setCoursesText] = useState('');

  return (
    <div className="bg-yellow-50 p-4 rounded">
      <h4 className="font-semibold mb-2">Complete your profile</h4>
      <p className="text-sm text-gray-600 mb-2">Enter the subjects/courses you take (comma separated).</p>
      <input className="w-full border rounded px-3 py-2 mb-2" value={coursesText} onChange={(e) => setCoursesText(e.target.value)} placeholder="e.g. Java, Python, Networking" />
      <div className="flex gap-2">
        <button onClick={() => onSave(coursesText)} className="px-4 py-2 bg-green-600 text-white rounded">Save</button>
      </div>
    </div>
  );
}

function startFaceRecognition(course) {
  if (!course) return alert('Select a course first');
  // This should open the recognition flow - currently we simply open the python API page or trigger frontend flow.
  // Implementation depends on how your face-recognition is wired. For now show a message.
  alert('Starting face recognition for: ' + course + '\n(Integration with camera/recognition flow needed)');
}

const StudentDashboard = () => {
  const [usn, setUsn] = useState('');
  const [attendance, setAttendance] = useState([]);
  const [periodLogs, setPeriodLogs] = useState([]);
  const [studentInfo, setStudentInfo] = useState(null);
  const [facultyName, setFacultyName] = useState(null);
  const [marking, setMarking] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [newCourse, setNewCourse] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [capturedPhoto, setCapturedPhoto] = useState(null); // data URL

  const fetchAll = async (queryUsn) => {
    try {
      const [attRes, perRes, studentsRes] = await Promise.all([
        axios.get('http://localhost:5001/api/attendance'),
        axios.get('http://localhost:5001/api/periodwise-attendance'),
        axios.get('http://localhost:5001/api/students')
      ]);

      setAttendance(attRes.data.filter(a => a.usn === queryUsn));
      setPeriodLogs(perRes.data.filter(p => p.usn === queryUsn));
      setStudentInfo(studentsRes.data.find(s => s.usn === queryUsn) || null);
    } catch (err) {
      console.error('Error fetching student data:', err);
      alert('Failed to fetch data from server');
    }
  };

  const handleLookup = (e) => {
    e.preventDefault();
    if (!usn) return alert('Enter USN');
    fetchAll(usn.trim());
  };

  // when studentInfo loads, set selectedCourse to first course (if any)
  useEffect(() => {
    if (studentInfo && Array.isArray(studentInfo.courses) && studentInfo.courses.length > 0) {
      setSelectedCourse(studentInfo.courses[0]);
    } else {
      setSelectedCourse('');
    }
    setFacultyName(null);
  }, [studentInfo]);

  // fetch faculty for the selected course
  useEffect(() => {
    const fetchFaculty = async () => {
      if (!selectedCourse) {
        setFacultyName(null);
        return;
      }
      try {
        const res = await axios.get('http://localhost:5001/api/faculty', { params: { course: selectedCourse } });
        if (res.data && res.data.length > 0) {
          setFacultyName(res.data[0].username || res.data[0].email || 'Faculty');
        } else {
          setFacultyName('No faculty assigned');
        }
      } catch (err) {
        console.error('Error fetching faculty:', err);
        setFacultyName('Error loading faculty');
      }
    };

    fetchFaculty();
  }, [selectedCourse]);

  const handleMarkAttendance = async () => {
    if (!studentInfo) return alert('Lookup your USN first');
    if (!selectedCourse) return alert('Select a course to mark attendance');
    setMarking(true);
    try {
      const res = await axios.post('http://localhost:5001/api/attendance', {
        usn: studentInfo.usn,
        name: studentInfo.name,
        course: selectedCourse
      });
      alert(res.data.message || 'Attendance marked');
      // refresh logs
      fetchAll(studentInfo.usn);
    } catch (err) {
      console.error('Marking attendance failed:', err);
      alert(err.response?.data?.message || 'Failed to mark attendance');
    } finally {
      setMarking(false);
    }
  };

  const handleSaveCourses = async (coursesInput) => {
    if (!studentInfo) return alert('Lookup your USN first');
    const courses = Array.isArray(coursesInput) ? coursesInput : coursesInput.split(',').map(s => s.trim()).filter(Boolean);
    try {
      const res = await axios.patch(`http://localhost:5001/api/students/${studentInfo.usn}`, { courses });
      alert(res.data.message || 'Profile updated');
      // refresh student info
      fetchAll(studentInfo.usn);
    } catch (err) {
      console.error('Saving courses failed:', err);
      alert('Failed to save courses');
    }
  };

  const handleAddCourse = async () => {
    if (!studentInfo) return alert('Lookup your USN first');
    const course = (newCourse || '').trim();
    if (!course) return alert('Enter a course to add');
    // Prevent duplicates (case-insensitive)
    const existing = Array.isArray(studentInfo.courses) ? studentInfo.courses : [];
    const exists = existing.some(c => c.toLowerCase() === course.toLowerCase());
    if (exists) {
      alert('This course is already in your list');
      return;
    }

    const updated = existing.concat(course);
    try {
      const res = await axios.patch(`http://localhost:5001/api/students/${studentInfo.usn}`, { courses: updated });
      alert(res.data.message || 'Course added');
      setNewCourse('');
      fetchAll(studentInfo.usn);
    } catch (err) {
      console.error('Adding course failed:', err);
      alert('Failed to add course');
    }
  };

  const handleRemoveCourse = async (courseToRemove) => {
    if (!studentInfo) return alert('Lookup your USN first');
    const updated = (studentInfo.courses || []).filter(c => c !== courseToRemove);
    try {
      const res = await axios.patch(`http://localhost:5001/api/students/${studentInfo.usn}`, { courses: updated });
      alert(res.data.message || 'Course removed');
      // if the removed course was selected, clear selection
      if (selectedCourse === courseToRemove) setSelectedCourse('');
      fetchAll(studentInfo.usn);
    } catch (err) {
      console.error('Removing course failed:', err);
      alert('Failed to remove course');
    }
  };

  // Webcam handlers
  const startCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return alert('Camera API not supported in this browser');
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (videoRef.current) videoRef.current.srcObject = s;
      setStream(s);
      setCapturedPhoto(null);
    } catch (err) {
      console.error('Error starting camera', err);
      alert('Unable to access camera');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      setStream(null);
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedPhoto(dataUrl);
    // stop camera after capture to save resources
    stopCamera();
  };

  const uploadCapturedPhoto = async () => {
    if (!studentInfo) return alert('Lookup your USN first');
    if (!capturedPhoto) return alert('No photo captured');
    try {
      const res = await axios.patch(`http://localhost:5001/api/students/${studentInfo.usn}`, { faceImage: capturedPhoto });
      alert(res.data.message || 'Photo uploaded for enrollment');
      // refresh student (server may update session)
      fetchAll(studentInfo.usn);
      setCapturedPhoto(null);
    } catch (err) {
      console.error('Uploading photo failed:', err);
      alert(err.response?.data?.message || 'Failed to upload photo');
    }
  };

  return (
    <div className="min-h-screen p-4 bg-split">
      <div className="flex gap-6">
        <div className="w-64 bg-white shadow-xl rounded-2xl p-4 flex flex-col justify-between min-h-[90vh]">
          <div>
            <h2 className="text-xl mt-5 font-bold text-center mb-6">Student Page</h2>
            <div className="flex flex-col gap-5">
              <Link to="/">
                <button className="flex items-center space-x-2 w-full text-left py-2 px-4 rounded-xl hover:bg-gray-100">Home</button>
              </Link>
            </div>
          </div>
        </div>

        <div className="flex-1">
          <div className="bg-white rounded-lg p-6 shadow">
            <h1 className="text-lg font-semibold mb-4">Student Dashboard</h1>

            <form onSubmit={handleLookup} className="flex gap-2 mb-4">
              <input value={usn} onChange={(e) => setUsn(e.target.value)} placeholder="Enter USN" className="px-3 py-2 rounded border w-64" />
              <button className="px-4 py-2 rounded bg-blue-600 text-white">Lookup</button>
            </form>

            {studentInfo ? (
              <div className="mb-4">
                <p><strong>Name:</strong> {studentInfo.name}</p>
                <p><strong>USN:</strong> {studentInfo.usn}</p>
                <p><strong>Course(s):</strong></p>
                {Array.isArray(studentInfo.courses) && studentInfo.courses.length > 0 ? (
                  <div className="mt-2 mb-2">
                    <ul className="mb-2">
                      {studentInfo.courses.map((c, idx) => (
                        <li key={idx} className="flex items-center justify-between bg-gray-100 rounded px-3 py-1 mb-1">
                          <span>{c}</span>
                          <button onClick={() => handleRemoveCourse(c)} className="text-sm text-red-600 px-2 py-1 rounded hover:bg-red-50">Remove</button>
                        </li>
                      ))}
                    </ul>

                    <div className="flex gap-2 items-center mb-3">
                      <input value={newCourse} onChange={(e) => setNewCourse(e.target.value)} placeholder="Add a course (e.g. Java)" className="flex-1 border rounded px-3 py-2" />
                      <button onClick={handleAddCourse} disabled={!newCourse.trim()} className={`px-4 py-2 rounded text-white ${newCourse.trim() ? 'bg-indigo-600' : 'bg-indigo-300 cursor-not-allowed'}`}>Add</button>
                    </div>

                    <div className="mt-3">
                      <label className="block mb-2">Select Subject to mark attendance:</label>
                      <select value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)} className="border rounded px-3 py-2 w-full">
                        <option value="">-- Select a course --</option>
                        {studentInfo.courses.map((c, idx) => (
                          <option key={idx} value={c}>{c}</option>
                        ))}
                      </select>

                      <p className="mt-2"><strong>Faculty:</strong> {facultyName || '—'}</p>
                      <div className="mt-3 flex gap-2">
                        <button onClick={handleMarkAttendance} disabled={marking} className="px-4 py-2 rounded bg-green-600 text-white">
                          {marking ? 'Marking...' : 'Mark Attendance'}
                        </button>
                        <button onClick={() => startFaceRecognition(selectedCourse)} className="px-4 py-2 rounded bg-blue-600 text-white">
                          Start Face Recognition
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <ProfileCompletion onSave={handleSaveCourses} />
                    <div className="mt-3">
                      <p className="text-sm text-gray-600">Or quickly add a course:</p>
                      <div className="flex gap-2 mt-2">
                        <input value={newCourse} onChange={(e) => setNewCourse(e.target.value)} placeholder="Add a course (e.g. Java)" className="flex-1 border rounded px-3 py-2" />
                        <button onClick={handleAddCourse} disabled={!newCourse.trim()} className={`px-4 py-2 rounded text-white ${newCourse.trim() ? 'bg-indigo-600' : 'bg-indigo-300 cursor-not-allowed'}`}>Add</button>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Webcam capture for first-time enrollment */}
                {studentInfo && (
                  <div className="mt-4 bg-gray-50 p-4 rounded">
                    <h4 className="font-semibold mb-2">Capture your photo for enrollment</h4>
                    <p className="text-sm text-gray-600 mb-2">Use your webcam to capture a frontal photo. This image will be used for face recognition.</p>

                    <div className="flex gap-4 flex-col md:flex-row">
                      <div className="flex-1">
                        <video ref={videoRef} autoPlay playsInline className="w-full bg-black rounded" style={{ maxHeight: 360 }} />
                        <div className="flex gap-2 mt-2">
                          {!stream ? (
                            <button onClick={startCamera} className="px-3 py-2 rounded bg-blue-600 text-white">Start Camera</button>
                          ) : (
                            <button onClick={stopCamera} className="px-3 py-2 rounded bg-red-600 text-white">Stop Camera</button>
                          )}
                          <button onClick={capturePhoto} className="px-3 py-2 rounded bg-green-600 text-white">Capture Photo</button>
                        </div>
                      </div>

                      <div className="w-full md:w-1/3">
                        <div className="mb-2">
                          <canvas ref={canvasRef} style={{ display: 'none' }} />
                          {capturedPhoto ? (
                            <img src={capturedPhoto} alt="Captured" className="w-full rounded border" />
                          ) : (
                            <div className="w-full h-48 bg-gray-200 rounded flex items-center justify-center text-sm text-gray-500">No photo captured</div>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button onClick={uploadCapturedPhoto} disabled={!capturedPhoto} className={`px-3 py-2 rounded text-white ${capturedPhoto ? 'bg-indigo-600' : 'bg-indigo-300 cursor-not-allowed'}`}>Upload Photo</button>
                          <button onClick={() => { setCapturedPhoto(null); }} className="px-3 py-2 rounded bg-gray-300">Clear</button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500 mb-4">No student info loaded. Enter USN to lookup.</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded">
                <h3 className="font-semibold mb-2">Daily Attendance Logs</h3>
                {attendance.length > 0 ? (
                  <ul className="text-sm">
                    {attendance.map((a) => (
                      <li key={a._id}>{new Date(a.recognizedAt).toLocaleString()} - {a.course}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">No daily logs for this student.</p>
                )}
              </div>

              <div className="bg-gray-50 p-4 rounded">
                <h3 className="font-semibold mb-2">Period-wise Logs</h3>
                {periodLogs.length > 0 ? (
                  <ul className="text-sm">
                    {periodLogs.map((p) => (
                      <li key={p._id}>{p.period} - {new Date(p.recognizedAt).toLocaleString()}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">No period-wise logs for this student.</p>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;

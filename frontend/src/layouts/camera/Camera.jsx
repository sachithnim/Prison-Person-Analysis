import React, { useEffect, useState, useRef } from 'react';
import { 
  Camera as CameraIcon, 
  Loader, 
  AlertCircle, 
  Play, 
  Square, 
  Upload, 
  CheckCircle, 
  Video, 
  Send, 
  BarChart3, 
  User,
  Shield,
  Activity,
  FileText,
  Radio,
  Clock,
  Settings
} from 'lucide-react';
import { useCamera } from '../../context/CameraContext';
import Button from '../../components/button/Button';
import Input from '../../components/input/Input';
import axiosInstance from '../../services/axiosInstance';
import toast from 'react-hot-toast';

export default function Camera() {
  const {
    videoRef,
    streamRef,
    isLoading,
    isCameraActive,
    error,
    devices,
    selectedDeviceId,
    startCamera,
    stopCamera,
    captureScreenshot,
    handleDeviceChange,
  } = useCamera();

  const [uploadedFile, setUploadedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  
  // Video recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState(null);
  const [videoBlob, setVideoBlob] = useState(null);
  const [showVideoForm, setShowVideoForm] = useState(false);
  const [videoUsername, setVideoUsername] = useState('');
  const [isSendingVideo, setIsSendingVideo] = useState(false);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  
  // Analysis states
  const [analysisUsername, setAnalysisUsername] = useState('');
  const [analysisData, setAnalysisData] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Ensure video displays when returning to this page
  useEffect(() => {
    if (videoRef.current && streamRef && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [videoRef, streamRef, isCameraActive]);

  // Cleanup media recorder on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        toast.error('Please upload a PDF file');
        return;
      }
      setUploadedFile(file);
    }
  };

  const handleFileUpload = async () => {
    if (!uploadedFile) {
      toast.error('Please select a PDF file to upload');
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', uploadedFile);

      const response = await axiosInstance.post('http://127.0.0.1:5010/api/admin/upload_medical_record', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const successMsg = response.data?.message || 'Medical record uploaded successfully!';
      toast.success(successMsg);
      setUploadedFile(null);
      const fileInput = document.getElementById('pdf-upload');
      if (fileInput) {
        fileInput.value = '';
      }
    } catch (error) {
      console.error('Error uploading file:', error);
      const msg = error?.response?.data?.message || 'Failed to upload file. Please try again.';
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleStartRecording = async () => {
    if (!isCameraActive || !streamRef.current) {
      toast.error('Please start the camera first');
      return;
    }

    try {
      recordedChunksRef.current = [];
      
      let mimeType = 'video/webm;codecs=vp9';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm;codecs=vp8';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'video/webm';
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = '';
          }
        }
      }
      
      const options = mimeType ? { mimeType } : {};
      const mediaRecorder = new MediaRecorder(streamRef.current, options);
      
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: mimeType || 'video/webm' });
        setVideoBlob(blob);
        const videoURL = URL.createObjectURL(blob);
        setRecordedVideo(videoURL);
        setShowVideoForm(true);
        setIsRecording(false);
      };

      mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        toast.error('Recording error occurred');
        setIsRecording(false);
      };

      mediaRecorder.start();
      setIsRecording(true);
      toast.success('Recording started...');

      setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 5000);
    } catch (error) {
      console.error('Error starting recording:', error);
      toast.error('Failed to start recording. Please ensure your browser supports video recording.');
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleSendVideo = async () => {
    if (!videoUsername.trim()) {
      toast.error('Please enter a username');
      return;
    }

    if (!videoBlob) {
      toast.error('No video recorded');
      return;
    }

    setIsSendingVideo(true);

    try {
      const formData = new FormData();
      formData.append('Username', videoUsername.trim());
      formData.append('video', videoBlob, 'video.webm');

      const response = await axiosInstance.post('http://127.0.0.1:5010/api/inmate/detect_emotion', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const successMsg = response.data?.message || 'Video sent successfully!';
      toast.success(successMsg);
      setShowVideoForm(false);
      setRecordedVideo(null);
      setVideoBlob(null);
      setVideoUsername('');
    } catch (error) {
      console.error('Error sending video:', error);
      const msg = error?.response?.data?.message || 'Failed to send video. Please try again.';
      toast.error(msg);
    } finally {
      setIsSendingVideo(false);
    }
  };

  const handleAnalyze = async () => {
    if (!analysisUsername.trim()) {
      toast.error('Please enter a username');
      return;
    }

    setIsAnalyzing(true);

    try {
      const response = await axiosInstance.post(
        "http://127.0.0.1:5010/api/admin/analyze_inmate",
        { Username: analysisUsername.trim() }
      );
      setAnalysisData(response.data);
      toast.success('Analysis completed!');
    } catch (error) {
      console.error('Error analyzing:', error);
      const msg = error?.response?.data?.message || 'Failed to analyze inmate. Please try again.';
      toast.error(msg);
      setAnalysisData(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans text-slate-900">
      
      {/* Sidebar / Monitor Control Panel */}
      <div className="w-full md:w-80 bg-white border-r border-slate-200 flex flex-col shadow-sm h-screen sticky top-0 overflow-y-auto z-10 hidden md:flex">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-200">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 leading-tight">SecureView</h1>
              <p className="text-xs text-slate-500 font-medium">Monitoring System</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-8">
          {/* Camera Controls */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Settings className="w-4 h-4 text-slate-400" />
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Device Settings</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Select Camera</label>
                <div className="relative">
                  <select
                    value={selectedDeviceId}
                    onChange={(e) => handleDeviceChange(e.target.value)}
                    disabled={isCameraActive}
                    className="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all disabled:opacity-50 appearance-none"
                  >
                    {devices.map((device, index) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label || `Camera ${index + 1}`}
                      </option>
                    ))}
                    {devices.length === 0 && <option value="">No cameras found</option>}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {!isCameraActive ? (
                  <button
                    onClick={startCamera}
                    disabled={isLoading || devices.length === 0}
                    className="flex justify-center items-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold rounded-lg transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed group"
                  >
                    <Play className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" />
                    Start Feed
                  </button>
                ) : (
                  <button
                    onClick={stopCamera}
                    className="flex justify-center items-center gap-2 px-4 py-3 bg-red-50 hover:bg-red-100 text-red-600 font-semibold rounded-lg transition-all border border-red-200"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    Stop Feed
                  </button>
                )}

                <button
                  onClick={isRecording ? handleStopRecording : handleStartRecording}
                  disabled={!isCameraActive}
                  className={`flex justify-center items-center gap-2 px-4 py-3 font-semibold rounded-lg transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed ${
                    isRecording 
                      ? 'bg-red-600 text-white animate-pulse' 
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <div className="w-2 h-2 rounded-full bg-white animate-bounce" />
                      Recording...
                    </>
                  ) : (
                    <>
                      <Video className="w-4 h-4" />
                      Capture Clip
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <FileText className="w-4 h-4 text-slate-400" />
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Medical Records</h3>
            </div>
            
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-4 transition-all hover:border-blue-400 hover:bg-blue-50/50 group">
              <input
                type="file"
                id="pdf-upload"
                onChange={handleFileChange}
                className="hidden"
                accept="application/pdf"
              />
              <label htmlFor="pdf-upload" className="cursor-pointer block">
                {uploadedFile ? (
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <FileText className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{uploadedFile.name}</p>
                      <p className="text-xs text-green-600 font-medium">Ready to upload</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-2">
                    <Upload className="w-6 h-6 text-slate-400 mx-auto mb-2 group-hover:text-blue-500 transition-colors" />
                    <p className="text-sm font-medium text-slate-700">Upload PDF Record</p>
                    <p className="text-xs text-slate-400 mt-1">Click to browse files</p>
                  </div>
                )}
              </label>
              
              {uploadedFile && (
                <button
                  onClick={handleFileUpload}
                  disabled={isUploading}
                  className="w-full mt-3 flex items-center justify-center gap-2 px-3 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50"
                >
                  {isUploading ? <Loader className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                  Confirm Upload
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-auto p-6 border-t border-slate-100">
          <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg border border-blue-100">
            <Activity className="w-4 h-4 text-blue-600 mt-0.5" />
            <p className="text-xs text-blue-800 leading-relaxed">
              System active. Global monitoring enabled across all connected nodes.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-y-auto">
        {/* Mobile Sidebar Toggle (Simplified for now, generally hidden on desktop) */}
        <div className="md:hidden p-4 bg-white border-b border-slate-200 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-600" />
              <span className="font-bold text-slate-900">SecureView</span>
            </div>
            {/* Mobile controls would go here */}
        </div>
        
        <div className="p-4 md:p-8 max-w-7xl w-full mx-auto space-y-6 md:space-y-8">
          
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Live Feed</h2>
              <p className="text-slate-500">Real-time surveillance & analysis console</p>
            </div>
            
            {/* Mobile-only visible simple controls or stats */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-full shadow-sm self-start sm:self-auto">
              <div className={`w-2 h-2 rounded-full ${isCameraActive ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
              <span className="text-xs font-semibold text-slate-600">
                {isCameraActive ? 'LIVE' : 'OFFLINE'}
              </span>
            </div>
          </div>
          
          {/* Mobile Control Access (Visible only on small screens) */}
          <div className="md:hidden grid grid-cols-2 gap-3">
             <button
               onClick={isCameraActive ? stopCamera : startCamera}
               className={`p-3 rounded-lg flex flex-col items-center justify-center gap-2 text-sm font-medium border ${
                 isCameraActive ? 'bg-red-50 border-red-200 text-red-700' : 'bg-blue-50 border-blue-200 text-blue-700'
               }`}
             >
                {isCameraActive ? <Square className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                {isCameraActive ? 'Stop Camera' : 'Start Camera'}
             </button>
             <button
              onClick={isRecording ? handleStopRecording : handleStartRecording}
              disabled={!isCameraActive}
              className={`p-3 rounded-lg flex flex-col items-center justify-center gap-2 text-sm font-medium border ${
                  isRecording 
                  ? 'bg-red-600 text-white border-red-700' 
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
             >
                <Video className="w-5 h-5" />
                {isRecording ? 'Stop Rec' : 'Record'}
             </button>
          </div>

          {/* Video Player */}
          <div className="relative bg-slate-900 rounded-2xl overflow-hidden shadow-xl aspect-video ring-1 ring-slate-900/5 group">
            {isLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-10">
                <Loader className="w-10 h-10 text-blue-500 animate-spin mb-4" />
                <p className="text-slate-400 text-sm font-medium animate-pulse">Initializing Secure Stream...</p>
              </div>
            )}

            {error && !isCameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/95 z-10">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                  <AlertCircle className="w-8 h-8 text-red-500" />
                </div>
                <p className="text-white font-semibold text-lg mb-2">Connection Failed</p>
                <p className="text-slate-400 text-sm max-w-xs text-center">{error}</p>
              </div>
            )}
            
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              autoPlay
              muted
            />

            {/* Video Overlays */}
            <div className="absolute top-4 right-4 flex gap-2">
              <div className="px-2 py-1 bg-black/40 backdrop-blur-md rounded text-xs font-mono text-white/90 border border-white/10 hidden sm:block">
                CAM-{selectedDeviceId ? selectedDeviceId.slice(0, 4) : '01'}
              </div>
              <div className="px-2 py-1 bg-black/40 backdrop-blur-md rounded text-xs font-mono text-white/90 border border-white/10 flex items-center gap-2">
                <Clock className="w-3 h-3" />
                {new Date().toLocaleTimeString()}
              </div>
            </div>

            {/* Rec Indicator */}
            {isRecording && (
              <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-red-600/90 backdrop-blur-sm rounded-full text-white text-xs font-bold animate-pulse shadow-lg shadow-red-900/20">
                <div className="w-2 h-2 bg-white rounded-full" />
                REC
              </div>
            )}
            
            {/* Grid Overlay (Optional visual flair) */}
            <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500">
              <div className="w-full h-full" style={{ 
                backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px)', 
                backgroundSize: '100px 100px' 
              }}></div>
            </div>
          </div>

          {/* Tools Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* 1. Emotion Detection (Video) */}
            {(showVideoForm || isRecording) && (
              <div className={`col-span-1 lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden transition-all duration-300 ${showVideoForm ? 'opacity-100 translate-y-0' : 'opacity-50 translate-y-4'}`}>
                <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-100 rounded-lg">
                      <Video className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">Emotion Analysis</h3>
                      <p className="text-xs text-slate-500">Submit video clip for AI processing</p>
                    </div>
                  </div>
                  {showVideoForm && (
                     <button
                     onClick={() => {
                       setShowVideoForm(false);
                       setRecordedVideo(null);
                       setVideoBlob(null);
                       setVideoUsername('');
                     }}
                     className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-2 rounded-lg transition-colors"
                   >
                     ✕
                   </button>
                  )}
                </div>
                
                <div className="p-6 grid md:grid-cols-2 gap-6">
                  <div className="bg-slate-900 rounded-lg overflow-hidden aspect-video relative group">
                    {recordedVideo ? (
                      <video src={recordedVideo} controls className="w-full h-full object-contain" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-500">
                        <p className="text-sm">Video preview will appear here</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col justify-center space-y-4">
                    <Input
                      type="text"
                      label="Inmate Identifier"
                      placeholder="Enter ID or Username"
                      value={videoUsername}
                      onChange={(e) => setVideoUsername(e.target.value)}
                      icon={User}
                    />
                    
                    <div className="pt-2 flex gap-3">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setShowVideoForm(false);
                          setRecordedVideo(null);
                          setVideoBlob(null);
                          setVideoUsername('');
                        }}
                        className="flex-1"
                      >
                        Discard
                      </Button>
                      <Button
                        variant="primary"
                        onClick={handleSendVideo}
                        disabled={!videoUsername.trim() || isSendingVideo || !recordedVideo}
                        loading={isSendingVideo}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                      >
                        <Send className="w-4 h-4 mr-2" />
                        Analyze Emotion
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. Comprehensive Analysis */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
               <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <BarChart3 className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">Inmate Analytics</h3>
                      <p className="text-xs text-slate-500">Deep behavioral profiling</p>
                    </div>
                  </div>
                </div>
                
                <div className="p-6">
                   <div className="flex flex-col sm:flex-row gap-4 items-end">
                      <div className="flex-1 w-full">
                        <Input
                          type="text"
                          label="Target Inmate"
                          placeholder="Search by username..."
                          value={analysisUsername}
                          onChange={(e) => setAnalysisUsername(e.target.value)}
                          icon={User}
                        />
                      </div>
                      <Button
                        variant="primary"
                        onClick={handleAnalyze}
                        disabled={!analysisUsername.trim() || isAnalyzing}
                        loading={isAnalyzing}
                        className="w-full sm:w-auto bg-purple-600 hover:bg-purple-700 mb-0.5" 
                      >
                        Run Analysis
                      </Button>
                   </div>
                   
                   <div className="mt-6 p-4 bg-purple-50 rounded-xl border border-purple-100">
                      <div className="flex items-start gap-3">
                         <div className="p-1.5 bg-white rounded-full text-purple-600 shadow-sm mt-0.5">
                            <Radio className="w-4 h-4" />
                         </div>
                         <div>
                            <p className="text-sm font-semibold text-purple-900">AI-Powered Insights</p>
                            <p className="text-xs text-purple-700 mt-1 leading-relaxed">
                               Generates a complete risk profile based on historical data, recent behavior, and emotion logs.
                            </p>
                         </div>
                      </div>
                   </div>
                </div>
            </div>

            {/* 3. Recent Alerts / Quick Stats */}
            <div className="bg-slate-50 rounded-xl border border-dashed border-slate-300 p-6 flex flex-col items-center justify-center text-center px-8">
               <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3 group-hover:bg-slate-200 transition-colors">
                  <Activity className="w-6 h-6 text-slate-400" />
               </div>
               <h4 className="text-sm font-semibold text-slate-900">System Activity</h4>
               <p className="text-xs text-slate-500 mt-1">
                  Real-time alerts and logs will appear here. Warning: System logs are read-only.
               </p>
            </div>

          </div>

          {/* Analysis Results Display */}
          {analysisData && analysisData.analysis && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50 to-white">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Analysis Report</h2>
                    <p className="text-xs text-slate-500 font-mono mt-1">REF: {Math.random().toString(36).substr(2, 9).toUpperCase()}</p>
                  </div>
                  <button 
                    onClick={() => setAnalysisData(null)}
                    className="text-slate-400 hover:text-slate-600 p-2 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Close Report
                  </button>
                </div>

                <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                  {/* Column 1: Risk & Conditions */}
                  <div className="p-6 space-y-6">
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Risk Assessment</p>
                      <div className={`p-4 rounded-xl border-2 ${
                        analysisData.analysis.risk_level === 'High' ? 'bg-red-50 border-red-100' :
                        analysisData.analysis.risk_level === 'Medium' ? 'bg-orange-50 border-orange-100' :
                        'bg-green-50 border-green-100'
                      }`}>
                         <div className="flex items-center justify-between mb-2">
                            <span className={`text-lg font-bold ${
                              analysisData.analysis.risk_level === 'High' ? 'text-red-700' :
                              analysisData.analysis.risk_level === 'Medium' ? 'text-orange-700' :
                              'text-green-700'
                            }`}>
                               {analysisData.analysis.risk_level} Level
                            </span>
                            {analysisData.analysis.urgent_alert && (
                               <span className="flex h-3 w-3 relative">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                               </span>
                            )}
                         </div>
                         <div className="w-full bg-slate-200 rounded-full h-2 mb-2">
                            <div className={`h-2 rounded-full ${
                               analysisData.analysis.risk_level === 'High' ? 'bg-red-500 w-[90%]' :
                               analysisData.analysis.risk_level === 'Medium' ? 'bg-orange-500 w-[60%]' :
                               'bg-green-500 w-[30%]'
                            }`}></div>
                         </div>
                         <p className="text-xs text-slate-600">
                            Based on cumulative behavioral data
                         </p>
                      </div>
                    </div>

                    {analysisData.analysis.suspected_conditions && (
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Observed Patterns</p>
                        <div className="flex flex-wrap gap-2">
                          {analysisData.analysis.suspected_conditions.map((condition, i) => (
                            <span key={i} className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium border border-slate-200">
                              {condition}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Column 2: Reasoning */}
                  <div className="p-6 md:col-span-2 space-y-6">
                     <div>
                        <h4 className="flex items-center gap-2 font-semibold text-slate-900 mb-3">
                           <Activity className="w-4 h-4 text-blue-500" />
                           Clinical Reasoning
                        </h4>
                        <div className="bg-slate-50 p-5 rounded-xl text-slate-700 text-sm leading-relaxed border border-slate-100">
                           {analysisData.analysis.reasoning}
                        </div>
                     </div>

                     {analysisData.analysis.recommended_actions && (
                        <div>
                           <h4 className="flex items-center gap-2 font-semibold text-slate-900 mb-3">
                              <CheckCircle className="w-4 h-4 text-green-500" />
                              Recommended Intervention
                           </h4>
                           <div className="grid sm:grid-cols-2 gap-3">
                              {analysisData.analysis.recommended_actions.map((action, i) => (
                                 <div key={i} className="flex items-start gap-3 p-3 bg-white border border-slate-100 rounded-lg shadow-sm">
                                    <div className="flex-shrink-0 w-6 h-6 bg-slate-100 rounded-full flex items-center justify-center text-xs font-bold text-slate-600">
                                       {i + 1}
                                    </div>
                                    <p className="text-sm text-slate-600 pt-0.5">{action}</p>
                                 </div>
                              ))}
                           </div>
                        </div>
                     )}
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

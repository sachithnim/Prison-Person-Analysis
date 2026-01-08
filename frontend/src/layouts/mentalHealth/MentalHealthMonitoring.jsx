import React, { useState } from 'react';
import { ClipboardList, Shield, Activity } from 'lucide-react';
import Button from '../../components/button/Button';
import SurveyModal from '../../components/surveyModal/SurveyModal';
import Camera from '../camera/Camera';

export default function MentalHealthMonitoring() {
  const [isSurveyModalOpen, setIsSurveyModalOpen] = useState(false);

  const handleSurveyClick = () => {
    setIsSurveyModalOpen(true);
  };

  return (
    <div className="space-y-8 p-6">
      <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
        <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-indigo-600 rounded-lg">
                <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
                <h1 className="text-3xl font-bold text-slate-900">Mental Health & Monitoring</h1>
                <p className="text-slate-600">Integrated workflow for inmate assessment and security</p>
            </div>
        </div>
      </div>

      {/* Section 1: Survey */}
      <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 text-sm">1</span>
                Inmate Survey
            </h2>
            <p className="text-slate-500 text-sm ml-10">Conduct initial mental health assessment</p>
        </div>
        
        <div className="p-8">
            <div className="flex flex-col items-center justify-center text-center space-y-6 max-w-2xl mx-auto">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-full p-6">
                <ClipboardList className="w-16 h-16 text-blue-600" />
            </div>
            <div>
                <h3 className="text-2xl font-bold text-slate-900 mb-2">Start New Assessment</h3>
                <p className="text-slate-600">
                Begin the standardized mental health survey to gather preliminary data on the inmate's condition.
                </p>
            </div>
            <Button
                variant="primary"
                size="lg"
                onClick={handleSurveyClick}
                className="min-w-[200px] shadow-md hover:shadow-lg transition-all"
            >
                <ClipboardList className="w-5 h-5" />
                Launch Survey
            </Button>
            </div>
        </div>
      </section>

      {/* Section 2: Monitoring */}
      <section className="space-y-4">
         <div className="flex items-center gap-2 px-2">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 text-sm">2</span>
                Security & Behavioral Monitoring
            </h2>
         </div>
         {/* Embedding the Camera component */}
         <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm">
             <Camera />
         </div>
      </section>

      {/* Survey Modal */}
      <SurveyModal
        isOpen={isSurveyModalOpen}
        onClose={() => setIsSurveyModalOpen(false)}
        inmateId={1} // Defaulting to 1 for now as per Dashboard usage
      />
    </div>
  );
}

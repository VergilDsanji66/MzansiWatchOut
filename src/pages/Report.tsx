import React, { useState } from 'react';
import { ExclamationTriangleIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useReports } from '../contexts/ReportsContext';
import { useToast } from '../contexts/ToastContext';
import LocationPicker from '../components/LocationPicker';

const Report: React.FC = () => {
  const { addReport, loading } = useReports();
  const { showToast } = useToast();
  const [type, setType] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [error, setError] = useState('');

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setImages([...images, ...files]);
    }
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleLocationChange = (data: { latitude: number; longitude: number; addressText: string }) => {
    setLatitude(data.latitude);
    setLongitude(data.longitude);
    setLocation(data.addressText);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!type || !description || !location || typeof latitude !== 'number' || typeof longitude !== 'number') {
      setError('Incident type, description, and location (with coordinates) are required.');
      return;
    }

    try {
      setError('');
      let imageBase64 = '';
      
      if (images.length > 0) {
        const file = images[0];
        const reader = new FileReader();
        reader.onload = async () => {
          imageBase64 = reader.result as string;
          
          await addReport({
            type,
            description,
            location,
            latitude,
            longitude,
            image: imageBase64,
          });
          
          showToast({ message: 'Report submitted successfully to the blockchain!', type: 'success' });
          resetForm();
        };
        reader.readAsDataURL(file);
      } else {
        await addReport({
          type,
          description,
          location,
          latitude,
          longitude,
        });
        
        showToast({ message: 'Report submitted successfully to the blockchain!', type: 'success' });
        resetForm();
      }
    } catch (error) {
      console.error('Error submitting report:', error);
      setError('Failed to submit report. Please try again.');
      showToast({ message: 'Failed to submit report. Please check your connection and try again.', type: 'error' });
    }
  };

  const resetForm = () => {
    setType('');
    setDescription('');
    setLocation('');
    setLatitude(undefined);
    setLongitude(undefined);
    setImages([]);
    setError('');
  };

  return (
    <div className="min-h-screen bg-white py-12 px-6">
      {/* Header Section */}
      <header className="text-center mb-6">
        <h1 className="text-3xl font-bold text-black mb-2">Report an Incident</h1>
        <p className="text-gray-600">Help make your community safer by sharing what you’ve seen.</p>
      </header>

      {/* Report Form Card */}
      <div className="max-w-3xl mx-auto">
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-md border border-gray-200 p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-gray-700 font-medium">Incident Type</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                required
                className="mt-1 block w-full border border-gray-200 rounded-lg p-3 focus:ring-black focus:border-black"
              >
                <option value="">Select type</option>
                <option value="Robbery">Robbery</option>
                <option value="Assault">Assault</option>
                <option value="Vandalism">Vandalism</option>
                <option value="Accident">Accident</option>
                <option value="Lost Item">Lost Item</option>
                <option value="Noise">Noise</option>
              </select>
            </label>

            <label className="block md:col-span-2">
              <span className="text-gray-700 font-medium">Description</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={4}
                placeholder="Describe the incident in detail"
                className="mt-1 block w-full border border-gray-200 rounded-lg p-3 focus:ring-black focus:border-black"
              ></textarea>
            </label>

            {/* Location via Map Picker (no manual typing) */}
            <div className="block md:col-span-2">
              <span className="text-gray-700 font-medium">Location</span>
              <div className="mt-2">
                <LocationPicker onChange={handleLocationChange} />
              </div>
              <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={location}
                  readOnly
                  required
                  placeholder="Selected address"
                  className="w-full border border-gray-200 rounded-lg p-3 bg-gray-50 text-gray-700"
                />
                <input
                  type="text"
                  value={typeof latitude === 'number' ? latitude.toFixed(6) : ''}
                  readOnly
                  required
                  placeholder="Latitude"
                  className="w-full border border-gray-200 rounded-lg p-3 bg-gray-50 text-gray-700"
                />
                <input
                  type="text"
                  value={typeof longitude === 'number' ? longitude.toFixed(6) : ''}
                  readOnly
                  required
                  placeholder="Longitude"
                  className="w-full border border-gray-200 rounded-lg p-3 bg-gray-50 text-gray-700"
                />
              </div>
            </div>

            <label className="block md:col-span-2">
              <span className="text-gray-700 font-medium">Upload Images</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
                className="mt-1 block w-full border border-gray-200 rounded-lg p-3 focus:ring-black focus:border-black"
              />
              {images.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {images.map((image, index) => (
                    <div key={index} className="relative">
                      <img
                        src={URL.createObjectURL(image)}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-20 object-cover rounded-lg hover:scale-105 transition-transform"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-1 right-1 bg-black text-white rounded-full p-1 hover:bg-gray-900"
                      >
                        <XMarkIcon className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="bg-black text-white font-semibold py-3 rounded-xl w-full hover:bg-gray-900 transition-transform hover:scale-105 disabled:bg-gray-400 disabled:cursor-not-allowed disabled:transform-none"
          >
            <ExclamationTriangleIcon className="w-5 h-5 mr-2 inline" />
            {loading ? 'Submitting to Blockchain...' : 'Submit Report'}
          </button>
        </form>

        {/* Feedback Messages */}
        {error && (
          <div className="bg-red-50 text-red-700 border border-red-300 p-3 rounded-lg mt-4 text-center">
            {error}
          </div>
        )}
      </div>
    </div>
  );
};

export default Report;

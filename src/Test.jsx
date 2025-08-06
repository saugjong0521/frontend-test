import { useState } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css'; // 스타일 필수

const Test = () => {
  const [value, setValue] = useState('');

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-2">Rich Text Editor</h2>
      <ReactQuill theme="snow" value={value} onChange={setValue} />
      <div className="mt-4">
        <h3 className="font-semibold">출력 결과 (HTML)</h3>
        <pre className="bg-gray-100 p-2 mt-2">{value}</pre>
      </div>
    </div>
  );
};

export default Test;

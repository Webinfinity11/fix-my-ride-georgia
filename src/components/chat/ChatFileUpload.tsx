
import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Upload, Image, Video, File, X } from 'lucide-react';

interface ChatFileUploadProps {
  onFileUploaded: (fileUrl: string, fileType: 'image' | 'video' | 'file', fileName: string) => Promise<boolean>;
}

interface UploadingFile {
  file: File;
  progress: number;
  type: 'image' | 'video' | 'file';
  preview?: string;
}

// Keep in sync with the chat-files bucket limits (20270102120000_chat_role_storage_hardening.sql).
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const ALLOWED_TYPES = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif',
  'video/mp4', 'video/quicktime', 'video/webm',
  'application/pdf', 'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

export const ChatFileUpload: React.FC<ChatFileUploadProps> = ({ onFileUploaded }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previews = useRef(new Map<File, string>());
  useEffect(() => {
    const active = previews.current;
    return () => {
      for (const url of active.values()) if (url) URL.revokeObjectURL(url);
      active.clear();
    };
  }, []);

  const getFileType = (file: File): 'image' | 'video' | 'file' => {
    if (file.type.startsWith('image/')) return 'image';
    if (file.type.startsWith('video/')) return 'video';
    return 'file';
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    files.forEach(file => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`${file.name}: ამ ტიპის ფაილი არ იგზავნება`);
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`${file.name}: ფაილი 25 MB-ზე დიდია`);
        return;
      }
      const fileType = getFileType(file);
      const uploadingFile: UploadingFile = {
        file,
        progress: 0,
        type: fileType,
        preview: fileType === 'image' ? URL.createObjectURL(file) : undefined
      };

      previews.current.set(file, uploadingFile.preview ?? '');
      setUploadingFiles(prev => [...prev, uploadingFile]);
      uploadFile(uploadingFile);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const uploadFile = async (uploadingFile: UploadingFile) => {
    try {
      const { file, type } = uploadingFile;
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      const filePath = `${user.id}/${fileName}`;

      if (!previews.current.has(file)) return;
      // Update progress to 50% when starting upload
      setUploadingFiles(prev => 
        prev.map(f => 
          f.file === file ? { ...f, progress: 50 } : f
        )
      );

      const { error } = await supabase.storage
        .from('chat-files')
        .upload(filePath, file);

      if (error) throw error;
      if (!previews.current.has(file)) {
        await supabase.storage.from('chat-files').remove([filePath]);
        return;
      }
      const { data: { publicUrl } } = supabase.storage.from('chat-files').getPublicUrl(filePath);
      if (await onFileUploaded(publicUrl, type, file.name)) {
        toast.success("ფაილი გაიგზავნა");
      }
    } catch {
      toast.error("ფაილის ატვირთვა ვერ მოხერხდა");
    } finally {
      removeUploadingFile(uploadingFile.file);
    }
  };

  const removeUploadingFile = (file: File) => {
    const url = previews.current.get(file);
    if (url) URL.revokeObjectURL(url);
    previews.current.delete(file);
    setUploadingFiles(prev => prev.filter(f => f.file !== file));
  };

  const getIcon = (type: 'image' | 'video' | 'file') => {
    switch (type) {
      case 'image': return <Image className="h-4 w-4" />;
      case 'video': return <Video className="h-4 w-4" />;
      default: return <File className="h-4 w-4" />;
    }
  };

  return (
    <>
      <Button
        type="button"
        aria-label="ფაილის ატვირთვა"
        variant="outline"
        size="icon"
        onClick={() => setIsOpen(true)}
        className="flex-shrink-0"
      >
        <Upload className="h-4 w-4" />
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>ფაილის ატვირთვა</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.accept = 'image/*';
                    fileInputRef.current.click();
                  }
                }}
                className="flex flex-col items-center p-4 h-auto"
              >
                <Image className="h-6 w-6 mb-2" />
                <span className="text-xs">ფოტო</span>
              </Button>
              
              <Button
                variant="outline"
                onClick={() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.accept = 'video/*';
                    fileInputRef.current.click();
                  }
                }}
                className="flex flex-col items-center p-4 h-auto"
              >
                <Video className="h-6 w-6 mb-2" />
                <span className="text-xs">ვიდეო</span>
              </Button>
              
              <Button
                variant="outline"
                onClick={() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.accept = '*/*';
                    fileInputRef.current.click();
                  }
                }}
                className="flex flex-col items-center p-4 h-auto"
              >
                <File className="h-6 w-6 mb-2" />
                <span className="text-xs">ფაილი</span>
              </Button>
            </div>

            {uploadingFiles.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-medium">მიმდინარე ატვირთვები:</h4>
                {uploadingFiles.map((uploadingFile, index) => (
                  <div key={index} className="border rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getIcon(uploadingFile.type)}
                        <span className="text-sm font-medium truncate">
                          {uploadingFile.file.name}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeUploadingFile(uploadingFile.file)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    {uploadingFile.preview && (
                      <img 
                        src={uploadingFile.preview} 
                        alt="Preview" 
                        className="w-full h-20 object-cover rounded mb-2"
                      />
                    )}
                    
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-gray-600">
                        <span>{Math.round(uploadingFile.progress)}%</span>
                        <span>{(uploadingFile.file.size / 1024 / 1024).toFixed(2)} MB</span>
                      </div>
                      <Progress value={uploadingFile.progress} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ALLOWED_TYPES.join(',')}
            onChange={handleFileSelect}
            className="hidden"
          />
        </DialogContent>
      </Dialog>
    </>
  );
};

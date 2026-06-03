import React, { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Plane, Users } from 'lucide-react';
import PilotDocuments from './PilotDocuments';
import { useAuth } from '@/contexts/AuthContext';

const QualificationControl: React.FC = () => {
  const { user } = useAuth();
  const canSeeAssessment = !!user && ['admin', 'training_manager', 'instructor'].includes(user.role);
  const [tab, setTab] = useState('pilots');

  return (
    <div className="animate-fade-in">
      <div className="px-6 pt-6 max-w-[1400px] mx-auto">
        <h1 className="text-2xl font-bold text-foreground">I. Модуль контроля квалификаций</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Сроки действия квалификаций, документы и оценивание сотрудников
        </p>

        <Tabs value={tab} onValueChange={setTab} className="mt-4">
          <TabsList>
            <TabsTrigger value="pilots" className="gap-1.5">
              <Plane className="w-4 h-4" /> Документы пилотов
            </TabsTrigger>
            <TabsTrigger value="cabin" className="gap-1.5">
              <Users className="w-4 h-4" /> Документы бортпроводников
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pilots" className="mt-0">
            <div className="-mx-6">
              <PilotDocuments mode="pilots" />
            </div>
          </TabsContent>

          <TabsContent value="cabin" className="mt-0">
            <div className="-mx-6">
              <PilotDocuments mode="cabin" showAssessment={canSeeAssessment} />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default QualificationControl;

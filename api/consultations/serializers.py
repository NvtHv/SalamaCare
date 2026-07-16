from rest_framework import serializers
from .models import Consultation, Ordonnance
from rendezvous.models import RendezVous


# ─── Ordonnance ───────────────────────────────────────────────
class OrdonnanceSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Ordonnance
        fields = ['id', 'medicament', 'posologie', 'duree']


# ─── Affichage consultation ───────────────────────────────────
class ConsultationSerializer(serializers.ModelSerializer):
    patient_nom = serializers.SerializerMethodField()
    medecin_nom = serializers.SerializerMethodField()
    ordonnances = OrdonnanceSerializer(many=True, read_only=True)

    def get_patient_nom(self, obj):
        full = obj.patient.user.get_full_name()
        return full.strip() if full.strip() else obj.patient.user.username

    def get_medecin_nom(self, obj):
        full = obj.medecin.user.get_full_name()
        return full.strip() if full.strip() else obj.medecin.user.username

    class Meta:
        model  = Consultation
        fields = [
            'id',
            'patient_nom', 'medecin_nom',
            'diagnostic', 'traitement', 'notes',
            'ordonnances',
            'created_at',
        ]


# ─── Création consultation ────────────────────────────────────
class CreerConsultationSerializer(serializers.Serializer):
    rdv_id     = serializers.IntegerField()
    diagnostic = serializers.CharField()
    traitement = serializers.CharField(required=False, default='')
    notes      = serializers.CharField(required=False, default='')

    def validate_rdv_id(self, value):
        if not RendezVous.objects.filter(id=value).exists():
            raise serializers.ValidationError("Rendez-vous introuvable")
        if Consultation.objects.filter(rendez_vous_id=value).exists():
            raise serializers.ValidationError("Une consultation existe déjà pour ce RDV")
        return value


# ─── Mise à jour consultation ─────────────────────────────────
class ConsultationUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Consultation
        fields = ['diagnostic', 'traitement', 'notes']


# ─── Ordonnance ajout ─────────────────────────────────────────
class AjouterOrdonnanceSerializer(serializers.Serializer):
    medicament = serializers.CharField()
    posologie  = serializers.CharField()
    duree      = serializers.CharField()
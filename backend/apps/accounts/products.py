from decimal import Decimal

from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import CompanyMember, Product


class QuantityInput(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=0, max_value=2_147_483_647)


class ProductInput(QuantityInput):
    name = serializers.CharField(max_length=120)
    price = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"))
    cost = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"))


def catalog(member):
    rows = []
    revenue = costs = Decimal("0.00")
    for item in Product.objects.filter(company_id=member.company_id).order_by("name", "pk"):
        sales = item.quantity * item.price
        expense = item.quantity * item.cost
        revenue += sales
        costs += expense
        rows.append(
            {
                "id": item.pk,
                "name": item.name,
                "price": str(item.price),
                "cost": str(item.cost),
                "quantity": item.quantity,
                "revenue": str(sales),
                "profit": str(sales - expense),
            }
        )
    return {
        "products": rows,
        "can_edit": member.role in ("owner", "accountant"),
        "revenue": str(revenue),
        "costs": str(costs),
        "profit": str(revenue - costs),
    }


@api_view(["GET", "POST"])
def products(request, company_id):
    member = get_object_or_404(CompanyMember, company_id=company_id, user=request.user)
    if request.method == "GET":
        return Response(catalog(member))
    if member.role not in ("owner", "accountant"):
        return Response({"detail": "Necesitas permiso para editar el catálogo."}, status=403)
    data = ProductInput(data=request.data)
    data.is_valid(raise_exception=True)
    try:
        with transaction.atomic():
            Product.objects.create(company_id=company_id, **data.validated_data)
    except IntegrityError:
        return Response({"detail": "Ya hay un producto con ese nombre."}, status=409)
    return Response(catalog(member), status=201)


@api_view(["PATCH"])
def product_quantity(request, company_id, product_id):
    member = get_object_or_404(CompanyMember, company_id=company_id, user=request.user)
    if member.role not in ("owner", "accountant"):
        return Response({"detail": "Necesitas permiso para registrar unidades."}, status=403)
    product = get_object_or_404(Product, company_id=company_id, pk=product_id)
    data = QuantityInput(data=request.data)
    data.is_valid(raise_exception=True)
    product.quantity = data.validated_data["quantity"]
    product.save(update_fields=["quantity"])
    return Response(catalog(member))
